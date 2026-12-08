import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One file per case study. Every number here is quoted from the project's own
// README or results files, with the same conditions (see CLAUDE.md, Rule 3).
const figure = z.object({
	value: z.string(), // as written, e.g. "1,110"
	label: z.string(), // what it counts, and under which conditions
});

export const collections = {
	work: defineCollection({
		loader: glob({ pattern: '*.md', base: './src/content/work' }),
		schema: z.object({
			title: z.string(),
			order: z.number(),
			featured: z.boolean().default(false), // shown in full on the home page
			year: z.string(),
			kind: z.string(), // the kind of work, a few words
			pitch: z.string(), // one sentence
			inspiredBy: z.string().optional(),
			github: z.string().url().optional(), // omitted when the repository is private
			status: z.string().optional(), // e.g. why something isn't running right now
			stack: z.array(z.string()),
			figures: z.array(figure).min(1).max(4), // the headline results, most important first
			conditions: z.string(), // where the numbers were measured
			media: z
				.object({
					src: z.string(),
					poster: z.string().optional(),
					alt: z.string(),
					caption: z.string(),
					width: z.number(),
					height: z.number(),
				})
				.optional(),
			charts: z
				.array(z.object({ src: z.string(), alt: z.string(), caption: z.string(), width: z.number(), height: z.number() }))
				.default([]),
		}),
	}),
};
