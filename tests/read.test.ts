import { describe, expect, it } from "vitest";
import { Marks } from "@/Helpers/Enums/Marks";
import { changedSections, FIXTURES, hasValidChecksum, OLD_FIXTURES, openManager, openSave, parse, read, view } from "./helpers";

describe.each(FIXTURES)("read %s", (file) => {
    const original = read(file);

    it("is a fixture with a valid structure and checksum", () => {
        parse(original);
        expect(hasValidChecksum(original)).toBe(true);
    });

    it("is not modified by a load", async () => {
        const save = await openSave(original);
        expect(Buffer.compare(save.data, original)).toBe(0);
    });

    it("gives the same bytes when every value is written back", async () => {
        const manager = await openManager(original);
        const achievements = original[0x18] === 0x7E ? 637 : 640;
        manager.achievements.slice(0, achievements).forEach((v, i) => manager.setAchievements(i + 1, v === 1));
        manager.items.slice().forEach((v, i) => manager.setItems(i + 1, v === 1));
        manager.challenges.slice().forEach((v, i) => manager.setChallenges(i + 1, v === 1));
        manager.mark.forEach((marks, char) => marks.forEach((v, mark) => manager.setMark(char, mark as Marks, v)));
        manager.updateChecksum();
        expect(Buffer.compare(manager.data, original)).toBe(0);
    });

    it("reads the same bestiary after write and read", async () => {
        const first = await openManager(original);
        first.saveBestiary();
        first.updateChecksum();
        const second = await openManager(first.data);
        for (const key of ["deaths", "kills", "hits", "encounters"] as const) {
            expect(second[key], key).toEqual(first[key]);
        }

        // Entries out of the game bestiary are dropped the first time, then nothing should move
        second.saveBestiary();
        second.updateChecksum();
        expect(Buffer.compare(second.data, first.data)).toBe(0);
        expect(changedSections(original, first.data).filter((section) => section !== 11)).toEqual([]);
    });
});

it("sees everything as done in a dead god save", async () => {
    const manager = await openManager(read("saves/deadgod_rep.dat"));
    expect(manager.achievements.slice(0, 637).every((v) => v === 1)).toBe(true);
    expect(manager.mark.flat().every((v) => v === 2)).toBe(true);
    expect(manager.challenges.every((v) => v === 1)).toBe(true);
});

it("sees nothing as done in a fresh save", async () => {
    const shown = view(await openSave(read("saves/fresh_rep.dat")));
    expect(shown.achievements.some((a: any) => a._unlocked)).toBe(false);
    expect(shown.challenges.some((c: any) => c._done)).toBe(false);
});

it("repairs a wrong checksum", async () => {
    const save = await openSave(read("saves/wrong checksum.dat"));
    expect(hasValidChecksum(save.data)).toBe(true);
});

it("repairs any wrong checksum", async () => {
    const data = read("saves/last_save.dat");
    data[data.length - 1] ^= 0xFF;
    expect(hasValidChecksum((await openSave(data)).data)).toBe(true);
});

it("rejects a file with a wrong header", async () => {
    const data = read("saves/last_save.dat");
    data[0] = 0;
    await expect(openManager(data)).rejects.toThrow("Invalid save file header");
});

it.each(OLD_FIXTURES)("refuses %s and keeps the current save", async (file) => {
    const current = read("saves/last_save.dat");
    const save = await openSave(current);
    const errors: string[] = [];
    save.addObserver({ update: (data: any) => data.error && errors.push(data.error) });
    await expect(save.load(read(file))).rejects.toThrow("too old");
    expect(errors).toEqual([expect.stringContaining("latest version of the game")]);
    expect(Buffer.compare(save.data, current)).toBe(0);
});

it("reads the statistics of last_save", async () => {
    const { stats } = view(await openSave(read("saves/last_save.dat")));
    expect(stats.get(0x04)).toBe(2235); // Mom's Heart
    expect(stats.get(0x28)).toBe(2177); // Deaths
    expect(stats.get(0x30)).toBe(3433); // Shopkeepers
    expect(stats.get(0x50)).toBe(754); // Donation machine
});

it("has no online statistics in a repentance save", async () => {
    const { stats } = view(await openSave(read("saves/fresh_rep.dat")));
    expect(Math.max(...stats.keys())).toBeLessThan(496 * 4);
});