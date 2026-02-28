import * as d3 from "d3";

// ── Types ──────────────────────────────────────────────────────────

export interface GraphNode extends d3.SimulationNodeDatum {
    id: string;
    title: string;
    folder: string;
    tasks: { text: string; completed: boolean }[];
    tags: string[];
    excerpt: string;
    radius: number;
    isFolder: boolean;
    fileCount?: number;
}

export interface GraphEdge extends d3.SimulationLinkDatum<GraphNode> {
    source: string | GraphNode;
    target: string | GraphNode;
    isParentLink: boolean;
}

// ── Folder color palette ───────────────────────────────────────────

const FOLDER_COLORS: Record<string, string> = {
    Ayautomate: "#8b5cf6",
    ClickUp: "#3b82f6",
    saas: "#10b981",
    "Fun Stuff": "#f59e0b",
    root: "#6366f1",
};

export function getFolderColor(folder: string): string {
    return FOLDER_COLORS[folder] || `hsl(${hashString(folder) % 360}, 65%, 55%)`;
}

function hashString(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
}

// ── Graph Class ────────────────────────────────────────────────────

export class VaultGraph {
    private svg: d3.Selection<SVGSVGElement, unknown, HTMLElement, any>;
    private g: d3.Selection<SVGGElement, unknown, HTMLElement, any>;
    private simulation: d3.Simulation<GraphNode, GraphEdge> | null = null;
    private nodes: GraphNode[] = [];
    private edges: GraphEdge[] = [];
    private onNodeClick: ((node: GraphNode) => void) | null = null;
    private currentTransform: d3.ZoomTransform = d3.zoomIdentity;

    // Exposed for gesture interaction
    private highlightedNodeId: string | null = null;
    private grabbedNode: GraphNode | null = null;

    constructor(svgSelector: string) {
        this.svg = d3.select<SVGSVGElement, unknown>(svgSelector);
        this.g = this.svg.append("g");

        // Zoom + pan
        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.2, 5])
            .on("zoom", (event) => {
                this.currentTransform = event.transform;
                this.g.attr("transform", event.transform);
            });

        this.svg.call(zoom);
    }

    setOnNodeClick(cb: (node: GraphNode) => void) {
        this.onNodeClick = cb;
    }

    // ── Gesture API ────────────────────────────────────────────

    /**
     * Find the nearest node to a screen position (pixels).
     * Returns null if no node within threshold.
     */
    findNodeAtScreen(screenX: number, screenY: number, threshold = 60): GraphNode | null {
        // Convert screen position to graph coordinates
        const [gx, gy] = this.currentTransform.invert([screenX, screenY]);

        let closest: GraphNode | null = null;
        let closestDist = Infinity;

        for (const node of this.nodes) {
            if (node.x == null || node.y == null) continue;
            const dx = node.x - gx;
            const dy = node.y - gy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const hitRadius = node.radius + (node.isFolder ? 20 : 10);

            if (dist < hitRadius + threshold && dist < closestDist) {
                closest = node;
                closestDist = dist;
            }
        }

        return closest;
    }

    /**
     * Highlight a node — add a glowing ring.
     */
    highlightNode(nodeId: string | null): void {
        // Remove previous highlight
        this.g.selectAll(".gesture-highlight").remove();

        this.highlightedNodeId = nodeId;
        if (!nodeId) return;

        const node = this.nodes.find((n) => n.id === nodeId);
        if (!node || node.x == null || node.y == null) return;

        this.g
            .append("circle")
            .attr("class", "gesture-highlight")
            .attr("cx", node.x)
            .attr("cy", node.y)
            .attr("r", node.radius + 18)
            .attr("fill", "none")
            .attr("stroke", "#ffffff")
            .attr("stroke-width", 2)
            .attr("stroke-opacity", 0.6)
            .attr("filter", "url(#glow)");
    }

    /**
     * Move a node to a new screen position (for gesture dragging).
     */
    moveNodeToScreen(nodeId: string, screenX: number, screenY: number): void {
        const [gx, gy] = this.currentTransform.invert([screenX, screenY]);
        const node = this.nodes.find((n) => n.id === nodeId);
        if (!node) return;

        node.fx = gx;
        node.fy = gy;
        this.simulation?.alpha(0.1).restart();
    }

    /**
     * Release a node from fixed position.
     */
    releaseNode(nodeId: string): void {
        const node = this.nodes.find((n) => n.id === nodeId);
        if (!node) return;
        node.fx = null;
        node.fy = null;
        this.simulation?.alpha(0.3).restart();
    }

    getNodes(): GraphNode[] {
        return this.nodes;
    }

    /**
     * Get folder node positions in screen pixel coordinates.
     * Used to draw annotations on the webcam canvas for Gemini.
     */
    getFolderScreenPositions(): { name: string; screenX: number; screenY: number; radius: number; color: string; fileCount: number }[] {
        const result: { name: string; screenX: number; screenY: number; radius: number; color: string; fileCount: number }[] = [];
        const svgNode = this.svg.node();
        if (!svgNode) return result;

        const svgRect = svgNode.getBoundingClientRect();

        for (const node of this.nodes) {
            if (!node.isFolder || node.x == null || node.y == null) continue;

            // Apply the current zoom transform to get screen coordinates
            const [sx, sy] = this.currentTransform.apply([node.x, node.y]);

            result.push({
                name: node.folder,
                screenX: sx + svgRect.left,
                screenY: sy + svgRect.top,
                radius: node.radius * this.currentTransform.k,
                color: getFolderColor(node.folder),
                fileCount: node.fileCount || 0,
            });
        }

        return result;
    }

    // ── Render ─────────────────────────────────────────────────

    render(data: { nodes: any[]; edges: any[] }) {
        const width = this.svg.node()!.clientWidth;
        const height = this.svg.node()!.clientHeight;

        // Build folder-centric nodes
        const folderMap = new Map<string, any[]>();
        for (const n of data.nodes) {
            const f = n.folder;
            if (!folderMap.has(f)) folderMap.set(f, []);
            folderMap.get(f)!.push(n);
        }

        this.nodes = [];
        this.edges = [];

        for (const [folder, files] of folderMap) {
            const folderId = `__folder__${folder}`;
            this.nodes.push({
                id: folderId,
                title: folder === "root" ? "📄 Root" : `📁 ${folder}`,
                folder,
                tasks: files.flatMap((f: any) => f.tasks || []),
                tags: [],
                excerpt: `${files.length} files`,
                radius: 28 + files.length * 4,
                isFolder: true,
                fileCount: files.length,
            });

            for (const file of files) {
                this.nodes.push({
                    ...file,
                    radius: Math.max(5, Math.min(12, 5 + (file.tasks?.length || 0) * 2)),
                    isFolder: false,
                });

                this.edges.push({
                    source: file.id,
                    target: folderId,
                    isParentLink: true,
                });
            }
        }

        for (const e of data.edges) {
            this.edges.push({
                source: e.source,
                target: e.target,
                isParentLink: false,
            });
        }

        // ── Render ────────────────────────────────────────────
        this.g.selectAll("*").remove();

        // SVG glow filter for gesture highlight
        const defs = this.svg.select("defs").empty()
            ? this.svg.append("defs")
            : this.svg.select("defs");

        (defs.node() as Element).innerHTML = "";
        const filter = defs.append("filter").attr("id", "glow");
        filter.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
        const merge = filter.append("feMerge");
        merge.append("feMergeNode").attr("in", "blur");
        merge.append("feMergeNode").attr("in", "SourceGraphic");

        // Links
        const links = this.g
            .append("g")
            .selectAll<SVGLineElement, GraphEdge>("line")
            .data(this.edges)
            .join("line")
            .attr("class", (d) => (d.isParentLink ? "link link-folder" : "link"))
            .attr("stroke", (d) => {
                if (!d.isParentLink) return "rgba(255,255,255,0.06)";
                const target = typeof d.target === "string" ? d.target : d.target.id;
                const folder = target.replace("__folder__", "");
                return getFolderColor(folder);
            })
            .attr("stroke-opacity", (d) => (d.isParentLink ? 0.25 : 0.06));

        // ── Folder hub nodes ──────────────────────────────────
        const folderNodes = this.g
            .append("g")
            .selectAll<SVGGElement, GraphNode>("g")
            .data(this.nodes.filter((n) => n.isFolder))
            .join("g")
            .attr("class", "folder-node")
            .on("click", (_event, d) => {
                if (this.onNodeClick) this.onNodeClick(d);
            })
            .call(this.dragBehavior());

        // Background glow
        folderNodes
            .append("circle")
            .attr("r", (d) => d.radius + 12)
            .attr("fill", (d) => getFolderColor(d.folder))
            .attr("fill-opacity", 0.06);

        // Main circle
        folderNodes
            .append("circle")
            .attr("class", "folder-bg")
            .attr("r", (d) => d.radius)
            .attr("fill", (d) => getFolderColor(d.folder))
            .attr("fill-opacity", 0.18)
            .attr("stroke", (d) => getFolderColor(d.folder))
            .attr("stroke-width", 2)
            .attr("stroke-opacity", 0.7);

        // Folder label
        folderNodes
            .append("text")
            .attr("class", "folder-label")
            .attr("dy", -4)
            .text((d) => d.title);

        // File count
        folderNodes
            .append("text")
            .attr("class", "folder-count")
            .attr("dy", 14)
            .text((d) => `${d.fileCount} files`);

        // ── File nodes ────────────────────────────────────────
        const fileNodes = this.g
            .append("g")
            .selectAll<SVGGElement, GraphNode>("g")
            .data(this.nodes.filter((n) => !n.isFolder))
            .join("g")
            .attr("class", "file-node")
            .on("click", (_event, d) => {
                if (this.onNodeClick) this.onNodeClick(d);
            })
            .call(this.dragBehavior());

        fileNodes
            .append("circle")
            .attr("r", (d) => d.radius)
            .attr("fill", (d) => getFolderColor(d.folder))
            .attr("fill-opacity", 0.7)
            .attr("stroke", (d) => getFolderColor(d.folder))
            .attr("stroke-opacity", 0.9);

        // Task ring
        fileNodes
            .filter((d) => d.tasks.length > 0)
            .append("circle")
            .attr("r", (d) => d.radius + 3)
            .attr("fill", "none")
            .attr("stroke", (d) => {
                const completed = d.tasks.filter((t) => t.completed).length;
                const ratio = completed / d.tasks.length;
                return ratio === 1 ? "#10b981" : ratio > 0 ? "#f59e0b" : "rgba(255,255,255,0.15)";
            })
            .attr("stroke-width", 1.5)
            .attr("stroke-dasharray", (d) => {
                const completed = d.tasks.filter((t) => t.completed).length;
                const ratio = completed / d.tasks.length;
                const circumference = 2 * Math.PI * (d.radius + 3);
                return `${circumference * ratio} ${circumference * (1 - ratio)}`;
            });

        // File label
        fileNodes
            .append("text")
            .attr("dy", (d) => d.radius + 14)
            .text((d) => (d.title.length > 16 ? d.title.slice(0, 14) + "…" : d.title));

        // ── Simulation ────────────────────────────────────────
        this.simulation = d3
            .forceSimulation(this.nodes)
            .force(
                "link",
                d3
                    .forceLink<GraphNode, GraphEdge>(this.edges)
                    .id((d) => d.id)
                    .distance((d) => (d.isParentLink ? 80 : 120))
                    .strength((d) => (d.isParentLink ? 0.6 : 0.1))
            )
            .force(
                "charge",
                d3.forceManyBody().strength((d) => ((d as GraphNode).isFolder ? -350 : -60))
            )
            .force("center", d3.forceCenter(width / 2, height / 2))
            .force(
                "collision",
                d3.forceCollide<GraphNode>().radius((d) => d.radius + 15)
            )
            .on("tick", () => {
                links
                    .attr("x1", (d) => (d.source as GraphNode).x!)
                    .attr("y1", (d) => (d.source as GraphNode).y!)
                    .attr("x2", (d) => (d.target as GraphNode).x!)
                    .attr("y2", (d) => (d.target as GraphNode).y!);

                folderNodes.attr("transform", (d) => `translate(${d.x},${d.y})`);
                fileNodes.attr("transform", (d) => `translate(${d.x},${d.y})`);

                // Update gesture highlight position
                if (this.highlightedNodeId) {
                    const hn = this.nodes.find((n) => n.id === this.highlightedNodeId);
                    if (hn && hn.x != null && hn.y != null) {
                        this.g
                            .selectAll<SVGCircleElement, unknown>(".gesture-highlight")
                            .attr("cx", hn.x)
                            .attr("cy", hn.y);
                    }
                }
            });
    }

    private dragBehavior() {
        return d3
            .drag<SVGGElement, GraphNode>()
            .on("start", (event, d) => {
                if (!event.active) this.simulation?.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            })
            .on("drag", (event, d) => {
                d.fx = event.x;
                d.fy = event.y;
            })
            .on("end", (event, d) => {
                if (!event.active) this.simulation?.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            });
    }
}
