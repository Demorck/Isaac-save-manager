import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Save } from "@/Models/Save";
import { SaveManager } from "@/Models/SaveManager";

const ASSETS = join(__dirname, "../assets");
const FIXTURES = readdirSync(ASSETS, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".dat"));
const VALID = FIXTURES.filter((f) => f !== "wrong checksum.dat");

const read = (file: string) => new Uint8Array(readFileSync(join(ASSETS, file)));

async function open(data: Uint8Array): Promise<SaveManager> {
    const manager = new SaveManager();
    await manager.load(data);
    return manager;
}

async function openSave(file: string): Promise<Save> {
    const save = new Save();
    await save.load(read(file));
    return save;
}

function storedChecksum(data: Uint8Array): number {
    return new DataView(data.buffer, data.byteOffset).getUint32(data.length - 4, true);
}

/** Checksum excluded */
function changedOffsets(before: Uint8Array, after: Uint8Array): number[] {
    expect(after.length).toBe(before.length);
    return [...before.keys()].filter((i) => i < before.length - 4 && before[i] !== after[i]);
}

beforeAll(() => {
    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => setTimeout(cb, 0));
});

it("has some fixtures", () => expect(VALID.length).toBeGreaterThan(0));

describe.each(VALID)("%s", (file) => {
    it("is not modified by a simple load", async () => {
        const manager = await open(read(file));
        expect(Buffer.compare(manager.data, read(file))).toBe(0);
    });

    it("recomputes the same checksum as the game", async () => {
        const manager = await open(read(file));
        manager.updateChecksum();
        expect(storedChecksum(manager.data)).toBe(storedChecksum(read(file)));
    });

    it("changes only one byte when toggling an achievement", async () => {
        const save = await openSave(file);
        const wasUnlocked = (await open(read(file))).achievements[0] === 1;
        save.toggleAchievement(1, !wasUnlocked);
        expect(changedOffsets(read(file), save.data)).toHaveLength(1);
        expect((await open(save.data)).achievements[0]).toBe(wasUnlocked ? 0 : 1);
    });

    it("keeps an edited enemy after a reload", async () => {
        const manager = await open(read(file));
        manager.setEntity(0, 11, 222, 3333, 70000);
        manager.updateChecksum();
        const again = await open(manager.data);
        expect([again.deaths[0], again.kills[0], again.hits[0], again.encounters[0]]).toEqual([11, 222, 3333, 70000]);
        expect(again.achievements).toEqual(manager.achievements);
        expect(again.items).toEqual(manager.items);
    });

    it("has a valid checksum after unlocking sins", async () => {
        const save = await openSave(file);
        save.unlockSins();
        const manager = new SaveManager();
        manager.updateChecksum(save.data);
        expect(storedChecksum(save.data)).toBe(storedChecksum(manager.data));
    });
});

it("repairs a wrong checksum", async () => {
    const manager = await open(read("wrong checksum.dat"));
    const repaired = manager.data.slice();
    manager.updateChecksum();
    expect(storedChecksum(repaired)).toBe(storedChecksum(manager.data));
});

it("rejects a file with a wrong header", async () => {
    const data = read(VALID[0]);
    data[0] = 0;
    await expect(open(data)).rejects.toThrow("Invalid save file header");
});