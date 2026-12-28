import { beforeAll, describe, expect, it } from "vitest";
import { Versions } from "@/Helpers/Enums/Versions";
import { Save } from "@/Models/Save";
import { hasValidChecksum, openSave, parse, read, view } from "./helpers";

describe("convert last_save to repentance", () => {
    const original = read("saves/last_save.dat");
    let save: Save;
    let before: Record<string, any>;
    let converted: Uint8Array;

    beforeAll(async () => {
        save = await openSave(original);
        before = view(save);
        converted = await save.convert();
    });

    it("gives a valid repentance file", () => {
        parse(converted);
        expect(hasValidChecksum(converted)).toBe(true);
        expect(converted[0x18]).toBe(0x7E);
    });

    it("keeps the progress", async () => {
        const after = view(await openSave(converted));
        expect(after.achievements).toEqual(before.achievements.slice(0, 637));
        expect(after.characters.map((c: any) => c._soloMarks)).toEqual(before.characters.map((c: any) => c._soloMarks));
        // Ids without item (43, 61...) are not converted
        const realItems = (items: any[]) => items.filter((item) => item._id !== -1);
        expect(realItems(after.items)).toEqual(realItems(before.items));
        for (const key of ["challenges", "bestiary"]) {
            expect(after[key], key).toEqual(before[key]);
        }

        expect([...after.stats]).toEqual([...before.stats].filter(([offset]) => offset < 496 * 4));
    });

    it("does not modify the online save", () => {
        expect(Buffer.compare(save.data, original)).toBe(0);
    });
});

it("keeps online marks when editing after a convert", async () => {
    const save = await openSave(read("saves/last_save.dat"));
    save.toggleOnlineMarks(2);
    await save.convert();
    save.toggleMark(0, 0, 1, Versions.REPENTANCE);
    expect(view(await openSave(save.data)).characters[0]._onlineMarks.get(0)).toBe(2);
});