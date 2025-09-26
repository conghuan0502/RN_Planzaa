/**
 * Utility functions for handling event poster images
 */

export interface PosterData {
  url?: string;
  filePath?: string;
  fileName?: string;
  originalName?: string;
  fileSize?: number;
  mimeType?: string;
  cloudinaryId?: string;
  uploadedAt?: string;
}

/**
 * Get the poster image URL from various poster data formats
 * @param poster - Poster data (string URL or object with url/filePath)
 * @returns The image URL or null if no valid URL found
 */
export function getPosterUrl(poster: string | PosterData | null | undefined): string | null {
  if (!poster) {
    return null;
  }

  // If it's already a string URL, return it
  if (typeof poster === 'string') {
    return poster;
  }

  // If it's an object, try to get the URL from url or filePath
  if (typeof poster === 'object') {
    return poster.url || poster.filePath || null;
  }

  return null;
}

/**
 * Check if poster data is valid and has a URL
 * @param poster - Poster data to check
 * @returns True if poster has a valid URL
 */
export function hasValidPoster(poster: string | PosterData | null | undefined): boolean {
  return getPosterUrl(poster) !== null;
}
