import fs from "fs";
import path from "path";

// ── Types ──────────────────────────────────────────────────────────

export interface VaultNode {
    id: string;         // relative path as ID
    title: string;
    folder: string;
    tasks: Task[];
    tags: string[];
    excerpt: string;    // first 200 chars of content
}

export interface Task {
    text: string;
    completed: boolean;
    file: string;       // which file this task belongs to
}

export interface VaultEdge {
    source: string;
    target: string;
}

export interface VaultGraph {
    nodes: VaultNode[];
    edges: VaultEdge[];
    tasks: Task[];
    stats: {
        totalFiles: number;
        totalTasks: number;
        completedTasks: number;
        folders: string[];
    };
}

// ── Parser ─────────────────────────────────────────────────────────

const WIKILINK_RE = /\[\[([^\]|#]+)(?:[|#][^\]]*)?]]/g;
const TAG_RE = /#([a-zA-Z][\w/-]*)/g;
const TASK_RE = /^[\s]*[-*]\s+\[([ xX])\]\s+(.+)$/gm;

function getAllMarkdownFiles(dir: string, base: string = dir): string[] {
    const results: string[] = [];
    if (!fs.existsSync(dir)) return results;

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        // Skip hidden dirs like .obsidian
        if (entry.name.startsWith(".")) continue;

        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            results.push(...getAllMarkdownFiles(fullPath, base));
        } else if (entry.name.endsWith(".md")) {
            results.push(path.relative(base, fullPath).replace(/\\/g, "/"));
        }
    }
    return results;
}

export function parseVault(vaultPath: string): VaultGraph {
    const files = getAllMarkdownFiles(vaultPath);
    const nodes: VaultNode[] = [];
    const edges: VaultEdge[] = [];
    const allTasks: Task[] = [];
    const fileSet = new Set(files.map((f) => f.replace(/\.md$/, "")));
    const folderSet = new Set<string>();

    for (const relPath of files) {
        const absPath = path.join(vaultPath, relPath);
        const content = fs.readFileSync(absPath, "utf-8");
        const title = relPath.replace(/\.md$/, "").split("/").pop() || relPath;
        const folder = relPath.includes("/") ? relPath.split("/")[0] : "root";
        folderSet.add(folder);

        // Extract tags
        const tags: string[] = [];
        let tagMatch;
        while ((tagMatch = TAG_RE.exec(content)) !== null) {
            tags.push(tagMatch[1]);
        }
        TAG_RE.lastIndex = 0;

        // Extract tasks
        const tasks: Task[] = [];
        let taskMatch;
        while ((taskMatch = TASK_RE.exec(content)) !== null) {
            const task: Task = {
                text: taskMatch[2].trim(),
                completed: taskMatch[1] !== " ",
                file: relPath,
            };
            tasks.push(task);
            allTasks.push(task);
        }
        TASK_RE.lastIndex = 0;

        // Extract wikilinks → edges
        let linkMatch;
        while ((linkMatch = WIKILINK_RE.exec(content)) !== null) {
            const target = linkMatch[1].trim();
            // Only create edge if target file exists in vault
            if (fileSet.has(target)) {
                edges.push({
                    source: relPath.replace(/\.md$/, ""),
                    target: target,
                });
            }
        }
        WIKILINK_RE.lastIndex = 0;

        // Build excerpt (first meaningful line, skip frontmatter)
        const lines = content.split("\n");
        let excerpt = "";
        let inFrontmatter = false;
        for (const line of lines) {
            if (line.trim() === "---") {
                inFrontmatter = !inFrontmatter;
                continue;
            }
            if (inFrontmatter) continue;
            const clean = line.replace(/^#+\s*/, "").trim();
            if (clean.length > 10) {
                excerpt = clean.slice(0, 200);
                break;
            }
        }

        nodes.push({
            id: relPath.replace(/\.md$/, ""),
            title,
            folder,
            tasks,
            tags,
            excerpt,
        });
    }

    return {
        nodes,
        edges,
        tasks: allTasks,
        stats: {
            totalFiles: nodes.length,
            totalTasks: allTasks.length,
            completedTasks: allTasks.filter((t) => t.completed).length,
            folders: Array.from(folderSet),
        },
    };
}
