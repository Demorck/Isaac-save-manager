import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { vi } from "vitest";
import { Manipulation } from "@/Helpers/Manipulation";
import { Save } from "@/Models/Save";
import { SaveManager } from "@/Models/SaveManager";

const ASSETS = join(__dirname, "../assets");
const ENTRY_SIZES = [1, 4, 4, 1, 1, 1, 1, 4, 4, 1];
const TABS = ["marks", "achievements", "items", "challenges", "bestiary", "stats"];

const ALL_FIXTURES = readdirSync(ASSETS, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith(".dat") && !file.endsWith("wrong checksum.dat"));

vi.stubGlobal("requestAnimationFrame", (callback: () => void) => setImmediate(callback));
vi.stubGlobal("fetch", async () => new Response(read("saves/fresh_rep.dat")));

export const FIXTURES = ALL_FIXTURES.filter((file) => read(file)[0x18] !== 0x81);
export const OLD_FIXTURES = ALL_FIXTURES.filter((file) => read(file)[0x18] === 0x81);


export function read(file: string): Uint8Array<ArrayBuffer> {
    return new Uint8Array(readFileSync(join(ASSETS, file)));
}

export async function openSave(data: Uint8Array): Promise<Save> {
    const save = new Save();
    await save.load(data.slice());
    return save;
}

export async function openManager(data: Uint8Array): Promise<SaveManager> {
    const manager = new SaveManager();
    await manager.load(data.slice());
    return manager;
}

/** Everything the site shows for this save */
export function view(save: Save): Record<string, any> {
    const shown: Record<string, any> = {};
    const observer = { update: (data: any) => Object.assign(shown, data) };
    save.addObserver(observer);
    TABS.forEach((tab) => save.populateContent(tab));
    save.removeObserver(observer);
    return structuredClone(shown);
}

export function uint32(data: Uint8Array, offset: number): number {
    return new DataView(data.buffer, data.byteOffset).getUint32(offset, true);
}

/**
 * Split a save without using the code of the site, so a bug there can't hide itself here.
 * Throw if the file is broken.
 */
export function parse(data: Uint8Array) {
    const sections: Uint8Array[] = [];
    let offset = 0x14;
    const header = data.slice(0, offset);

    for (const [i, size] of ENTRY_SIZES.entries()) {
        const type = uint32(data, offset);
        const end = offset + 12 + uint32(data, offset + 8) * size;
        if (type !== i + 1 || end > data.length) {
            throw new Error(`Section ${i + 1} is broken: type ${type}, end ${end}`);
        }
        sections.push(data.slice(offset, end));
        offset = end;
    }

    const [type, size, count] = [0, 4, 8].map((shift) => uint32(data, offset + shift));
    offset += 12;
    const bestiary: Uint8Array[] = [];
    for (let i = 0; i < count; i++) {
        const end = offset + 8 + uint32(data, offset + 4) * 2;
        bestiary.push(data.slice(offset, end));
        offset = end;
    }
    const total = bestiary.reduce((sum, part) => sum + uint32(part, 4), 0);
    if (type !== 11 || count !== 4 || total !== size || offset > data.length - 4) {
        throw new Error(`Bestiary is broken: type ${type}, count ${count}, size ${size}, real size ${total}`);
    }

    return { header, sections, bestiary, tail: data.slice(offset, -4) };
}

export function hasValidChecksum(data: Uint8Array): boolean {
    return uint32(data, data.length - 4) === Manipulation.calculateChecksum(data, 0x10, data.length - 0x14);
}

export function changedSections(before: Uint8Array, after: Uint8Array): number[] {
    const [a, b] = [parse(before), parse(after)];
    const partsOf = (save: typeof a) => [save.header, ...save.sections, Buffer.concat(save.bestiary), save.tail];
    const others = partsOf(b);
    return partsOf(a).flatMap((part, i) => (Buffer.compare(part, others[i]) === 0 ? [] : [i]));
}