import { html } from "lit-html";
import { StatisticGroup } from "@/Helpers/Statistics";

export const getStatisticsTemplate = (group: StatisticGroup, stats: Map<number, number>, open: boolean) => {
    let statistics = group.statistics.filter(([_, offset]) => stats.has(offset));
    if (statistics.length === 0) return html``;

    return html`
        <div class="card-inner rounded-lg p-4" ?open=${open}>
            <div class="cursor-pointer font-bold">${group.title}</div>
            <ul class="list-none pt-2">
                ${statistics.map(([label, offset]) => html`
                    <li class="stat-row flex justify-between gap-4 py-2">
                        <span>${label}:</span>
                        <span class="font-bold color-accent">${stats.get(offset)}</span>
                    </li>
                `)}
            </ul>
        </div>
    `;
};