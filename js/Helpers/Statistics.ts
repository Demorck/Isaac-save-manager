import { ECharacters } from "@/Helpers/Enums/ECharacters";

export interface StatisticGroup {
    title: string;
    statistics: [label: string, offset: number][];
}

const SINS = [
    "Eternal", "Heartless", "Envious", "Dressed Up", "Prideful", "Savior", "Wrathful", "Big Boss", "Explorer",
    "Expressive", "Gluttonous", "Reckless", "Escape Artist", "Gambler", "Greedy", "Mystic", "Pill Popper",
    "Big Spender", "Janitor", "Lustful", "Slothful",
];

// characters are not in a row...
const GREED_OFFSETS = Array.from({ length: 34 }, (_, i) => {
    if (i < 14) return 0x27C + i * 4;
    if (i === 14) return 0x350;
    return 0x604 + (i - 15) * 4;
});

/** From Repentogon */
export const STATISTICS: StatisticGroup[] = [
    {
        title: "General",
        statistics: [
            ["Deaths", 0x28],
            ["Win streak", 0x58],
            ["Best streak", 0x5C],
            ["Losing streak", 0x1C4],
            ["Eden tokens", 0x54],
            ["Coins in donation machine", 0x50],
            ["Coins in greed donation machine", 0x1CC],
        ],
    },
    {
        title: "Kills",
        statistics: [
            ["Mom's Heart", 0x04],
            ["Isaac", 0x2C],
            ["Satan", 0x34],
            ["Blue Baby", 0x60],
            ["The Lamb", 0x64],
            ["Mega Satan", 0x68],
            ["Boss Rush cleared", 0x1BC],
            ["Hush", 0x278],
            ["Delirium", 0x2EC],
            ["Mother", 0x7AC],
            ["The Beast", 0x7B0],
            ["Baby Plum", 0x7B4],
            ["Shopkeepers", 0x30],
            ["Battery Bums", 0x7B8],
        ],
    },
    {
        title: "Exploration",
        statistics: [
            ["Rocks broken", 0x08],
            ["Tinted rocks broken", 0x0C],
            ["Super special rocks broken", 0x10],
            ["Poops destroyed", 0x14],
            ["Rainbow poops destroyed", 0x308],
            ["Secret room walls opened", 0x31C],
            ["Arcades entered", 0x24],
            ["Beds used", 0x328],
        ],
    },
    {
        title: "Items and machines",
        statistics: [
            ["Pills eaten", 0x18],
            ["Cards used", 0x310],
            ["XIII - Death used", 0x1C],
            ["Batteries collected", 0x30C],
            ["Chests opened with a key", 0x318],
            ["Shop items bought", 0x314],
            ["Angel deals taken", 0x3C],
            ["Devil deals taken", 0x40],
            ["Shell games played", 0x38],
            ["Blood donation machines used", 0x44],
            ["Slot machines broken", 0x48],
            ["Items from Battery Bums", 0x7BC],
            ["Blood Clots taken", 0x320],
            ["Rubber Cements taken", 0x324],
            ["Eden's Blessings for next run", 0x1C8],
        ],
    },
    {
        title: "Dailies",
        statistics: [
            ["Played", 0x2F8],
            ["Won", 0x304],
            ["Win streak", 0x300],
            ["Best streak", 0x824],
            ["Losing streak", 0x828],
        ],
    },
    {
        title: "Greed coins donated",
        statistics: GREED_OFFSETS.map((offset, i) => [ECharacters.get(i), offset]),
    },
    {
        title: "Online",
        statistics: [
            ["Win streak", 0x7C4],
            ["Best streak", 0x7C8],
            ["Losing streak", 0x7CC],
        ],
    },
    {
        title: "Online sins",
        statistics: SINS.map((sin, i) => [sin, 0x7D0 + i * 4]),
    },
];