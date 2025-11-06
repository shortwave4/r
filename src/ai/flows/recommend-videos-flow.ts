'use server';
/**
 * @fileOverview A video recommendation AI agent.
 *
 * - recommendVideos - A function that handles the video recommendation process.
 * - RecommendVideosInput - The input type for the recommendVideos function.
 * - RecommendVideosOutput - The return type for the recommendVideos function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { Video } from '@/lib/types';

const RecommendVideosInputSchema = z.object({
  currentVideo: z.object({
    id: z.string(),
    description: z.string(),
    userId: z.string(),
  }),
  allVideos: z.array(z.object({
      id: z.string(),
      description: z.string(),
      userId: z.string(),
      posterUrl: z.string(),
      videoUrl: z.string(),
      likes: z.number(),
      shares: z.number(),
      views: z.number(),
      commentCount: z.number(),
  }))
});
export type RecommendVideosInput = z.infer<typeof RecommendVideosInputSchema>;

const RecommendedVideoSchema = z.object({
    id: z.string().describe('The ID of the recommended video.'),
    reason: z.string().describe('A short reason why this video is being recommended.'),
});

const RecommendVideosOutputSchema = z.object({
  recommendations: z.array(RecommendedVideoSchema).describe('A list of recommended videos.'),
});
export type RecommendVideosOutput = z.infer<typeof RecommendVideosOutputSchema>;

export async function recommendVideos(input: RecommendVideosInput): Promise<RecommendVideosOutput> {
  return recommendVideosFlow(input);
}

const recommendVideosFlow = ai.defineFlow(
  {
    name: 'recommendVideosFlow',
    inputSchema: RecommendVideosInputSchema,
    outputSchema: RecommendVideosOutputSchema,
  },
  async (input) => {
    
    // Filter out the current video from the list of all videos
    const otherVideos = input.allVideos.filter(video => video.id !== input.currentVideo.id);

    // If there are no other videos to recommend from, return an empty list.
    if (otherVideos.length === 0) {
      return { recommendations: [] };
    }
    
    // Create a simplified list of other videos for the prompt
    const otherVideosForPrompt = otherVideos.map(video => ({
      id: video.id,
      description: video.description,
      userId: video.userId,
    }));
    
    const prompt = ai.definePrompt({
        name: 'recommendVideosPrompt',
        input: {
            schema: z.object({
                currentVideo: RecommendVideosInputSchema.shape.currentVideo,
                otherVideos: z.array(z.object({
                    id: z.string(),
                    description: z.string(),
                    userId: z.string(),
                })),
            })
        },
        output: {schema: RecommendVideosOutputSchema},
        prompt: `You are a video recommendation engine. Your task is to recommend 5 videos from the list of "other videos" that are similar to the "current video".

        For each recommendation, provide a short, compelling reason why the user might like it, based on the content of the current video.
        
        Current Video:
        - ID: {{{currentVideo.id}}}
        - Description: "{{{currentVideo.description}}}"
        - Creator ID: {{{currentVideo.userId}}}
        
        Here are the other videos available to recommend from:
        {{#each otherVideos}}
        - ID: {{{this.id}}}, Description: "{{{this.description}}}", Creator ID: {{{this.userId}}}
        {{/each}}

        Generate 5 recommendations. Only return videos from the provided list.`,
    });

    const {output} = await prompt({
        currentVideo: input.currentVideo,
        otherVideos: otherVideosForPrompt,
    });
    
    return output!;
  }
);
