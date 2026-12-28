import { describe, expect, it } from "vitest";
import { jsonEntity } from "@/Helpers/Enums/IEntity";
import { Versions } from "@/Helpers/Enums/Versions";
import { Save } from "@/Models/Save";
import {
    changedSections,
    FIXTURES,
    hasValidChecksum,
    openManager,
    openSave,
    parse,
    read,
    uint32,
    view
} from "./helpers";

type Edit = [name: string, section: number, edit: (save: Save) => void];

const range = (length: number) => Array.from({ length }, (_, i) => i);

const EDITS: Edit[] = [
    ["unlock one achievement", 1, (save) => save.toggleAchievement(42, true)],
    ["lock one achievement", 1, (save) => save.toggleAchievement(42, false)],
    ["unlock all achievements", 1, (save) => save.toggleAchievements(true)],
    ["lock all achievements", 1, (save) => save.toggleAchievements(false)],
    ["set one solo mark", 2, (save) => save.toggleMark(3, 4, 1, Versions.REPENTANCE)],
    ["set all solo marks", 2, (save) => save.toggleSoloMarks(2)],
    ["remove all solo marks", 2, (save) => save.toggleSoloMarks(0)],
    ["see one item", 4, (save) => save.toggleItem(105, true)],
    ["see all items", 4, (save) => save.toggleItems(true)],
    ["unsee all items", 4, (save) => save.toggleItems(false)],
    ["finish one challenge", 7, (save) => save.toggleChallenge(45, true)],
    ["finish all challenges", 7, (save) => save.toggleChallenges(true)],
    ["reset all challenges", 7, (save) => save.toggleChallenges(false)],
    ["edit one enemy", 11, (save) =>
        save.updateEnemy(jsonEntity[5].id, jsonEntity[5].variant, 1, 256, 65536, 2147483647)],
    ["unlock bestiary", 11, (save) => save.unlockBestiary()],
];

const ONLINE_EDITS: Edit[] = [
    ["set one online mark", 2, (save) => save.toggleMark(3, 4, 1, Versions.ONLINE)],
    ["set all online marks", 2, (save) => save.toggleOnlineMarks(2)],
    ["remove all online marks", 2, (save) => save.toggleOnlineMarks(0)],
    ["set a full character", 2, (save) => save.toggleCharacter(20, 2)],
];

async function check(original: Uint8Array, section: number, edit: (save: Save) => void): Promise<void> {
    const save = await openSave(original);
    edit(save);
    expect(hasValidChecksum(save.data)).toBe(true);
    expect(changedSections(original, save.data).filter((changed) => changed !== section)).toEqual([]);
    expect(stored(view(await openSave(save.data)))).toEqual(stored(view(save)));
}

/** Variants like 0.1 are only for the site, they are never in the file */
function stored(shown: Record<string, any>): Record<string, any> {
    return { ...shown, bestiary: shown.bestiary.filter((entity: any) => Number.isInteger(entity._variant)) };
}

describe.each(FIXTURES)("edit %s", (file) => {
    const original = read(file);

    it.each(EDITS)("%s", async (_name, section, edit) => check(original, section, edit));

    it("unlock sins without breaking the marks", async () => {
        const save = await openSave(original);
        const before = view(save);
        save.unlockSins();
        expect(hasValidChecksum(save.data)).toBe(true);
        expect(changedSections(original, save.data).filter((changed) => changed !== 2)).toEqual([]);

        const after = view(save);
        expect(view(await openSave(save.data))).toEqual(after);
        expect({ ...after, stats: before.stats }).toEqual(before);
    });
});

describe("edit online marks of last_save", () => {
    it.each(ONLINE_EDITS)("%s", async (_name, section, edit) => check(read("saves/last_save.dat"), section, edit));
});

it.each(["saves/fresh_rep.dat", "saves/last_save.dat"])("gives its own byte to each mark in %s", async (file) => {
    const manager = await openManager(read(file));
    const expected = range(34).map((char) => range(12).map((mark) => (char * 12 + mark) % 251));
    expected.forEach((marks, char) => marks.forEach((value, mark) => manager.setMark(char, mark, value)));
    manager.updateChecksum();
    expect((await openManager(manager.data)).mark).toEqual(expected);
});

it("can open a repentance save after an online one", async () => {
    const original = read("saves/fresh_rep.dat");
    const save = await openSave(read("saves/last_save.dat"));
    await save.load(original.slice());
    save.toggleAchievements(true);
    expect(changedSections(original, save.data)).toEqual([1]);
});

it("unlocks the 21 sins and no other statistic", async () => {
    const original = read("saves/last_save.dat");
    const counters = (data: Uint8Array) => range(523).map((i) => uint32(parse(data).sections[1], 12 + i * 4));
    const save = await openSave(original);
    save.unlockSins();
    expect(counters(save.data)).toEqual(counters(original).map((v, i) => (i >= 500 && i <= 520 ? 69 : v)));
});