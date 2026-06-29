import { LostItem, FoundItem, MatchResult } from '../types';

// Standard colors and their RGB values for pixel matching
const STANDARD_COLORS = [
  { name: 'Red', r: 220, g: 38, b: 38 },
  { name: 'Blue', r: 37, g: 99, b: 235 },
  { name: 'Green', r: 22, g: 163, b: 74 },
  { name: 'Yellow', r: 234, g: 179, b: 8 },
  { name: 'Black', r: 15, g: 23, b: 42 },
  { name: 'White', r: 250, g: 250, b: 250 },
  { name: 'Orange', r: 249, g: 115, b: 22 },
  { name: 'Purple', r: 147, g: 51, b: 234 },
  { name: 'Brown', r: 120, g: 53, b: 4 },
  { name: 'Grey', r: 100, g: 116, b: 139 },
  { name: 'Teal', r: 13, g: 148, b: 136 },
  { name: 'Pink', r: 236, g: 72, b: 153 }
];

/**
 * Client-side programmatically real dominant color extractor.
 * Draws image to a small canvas, samples pixels, computes average RGB,
 * and matches it to the closest standard color name.
 */
export async function extractDominantColor(file: File): Promise<{ color: string; hex: string; rgb: { r: number; g: number; b: number } }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Create offscreen canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ color: 'Black', hex: '#0f172a', rgb: { r: 15, g: 23, b: 42 } });
          return;
        }

        // Draw image downscaled to speed up processing (e.g. 50x50)
        canvas.width = 50;
        canvas.height = 50;
        ctx.drawImage(img, 0, 0, 50, 50);

        try {
          const imgData = ctx.getImageData(0, 0, 50, 50).data;
          let totalR = 0, totalG = 0, totalB = 0, count = 0;

          // Sample pixels skipping alpha 0
          for (let i = 0; i < imgData.length; i += 4) {
            const r = imgData[i];
            const g = imgData[i + 1];
            const b = imgData[i + 2];
            const a = imgData[i + 3];

            if (a > 200) { // Solid colors
              totalR += r;
              totalG += g;
              totalB += b;
              count++;
            }
          }

          if (count === 0) {
            resolve({ color: 'White', hex: '#fafafa', rgb: { r: 250, g: 250, b: 250 } });
            return;
          }

          const avgR = Math.round(totalR / count);
          const avgG = Math.round(totalG / count);
          const avgB = Math.round(totalB / count);

          // Find closest standard color
          let minDistance = Infinity;
          let closestColor = STANDARD_COLORS[0].name;

          STANDARD_COLORS.forEach((color) => {
            const dist = Math.sqrt(
              Math.pow(color.r - avgR, 2) +
              Math.pow(color.g - avgG, 2) +
              Math.pow(color.b - avgB, 2)
            );
            if (dist < minDistance) {
              minDistance = dist;
              closestColor = color.name;
            }
          });

          const componentToHex = (c: number) => {
            const hex = c.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
          };
          const hex = `#${componentToHex(avgR)}${componentToHex(avgG)}${componentToHex(avgB)}`;

          resolve({
            color: closestColor,
            hex,
            rgb: { r: avgR, g: avgG, b: avgB }
          });
        } catch (e) {
          // Cross-origin fallback
          resolve({ color: 'Grey', hex: '#64748b', rgb: { r: 100, g: 116, b: 139 } });
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Simulated OCR & Object detection mapping based on file patterns.
 * Analyzes filename keywords to pre-populate details.
 */
export function analyzeItemFileDetails(file: File): {
  suggestedCategory: string;
  suggestedName: string;
  detectedText: string;
  confidenceScore: number;
} {
  const name = file.name.toLowerCase();
  let suggestedCategory = 'Other';
  let suggestedName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
  let detectedText = '';
  let confidenceScore = 75; // Baseline confidence

  if (name.includes('wallet') || name.includes('purse')) {
    suggestedCategory = 'Wallet';
    suggestedName = 'Student Wallet';
    confidenceScore = 92;
  } else if (name.includes('card') || name.includes('id') || name.includes('license') || name.includes('badge')) {
    suggestedCategory = 'ID Card';
    suggestedName = 'Campus ID Card';
    detectedText = 'CAMPUS STUDENT ID CARD OFFICE';
    confidenceScore = 95;
  } else if (name.includes('phone') || name.includes('iphone') || name.includes('samsung') || name.includes('mobile')) {
    suggestedCategory = 'Mobile Phone';
    suggestedName = 'Smart Phone';
    confidenceScore = 90;
  } else if (name.includes('key') || name.includes('fob')) {
    suggestedCategory = 'Keys';
    suggestedName = 'Keyring Set';
    confidenceScore = 88;
  } else if (name.includes('bag') || name.includes('backpack') || name.includes('pack')) {
    suggestedCategory = 'Bag';
    suggestedName = 'Backpack';
    confidenceScore = 85;
  } else if (name.includes('bottle') || name.includes('flask') || name.includes('mug')) {
    suggestedCategory = 'Bottle';
    suggestedName = 'Water Bottle';
    confidenceScore = 82;
  } else if (name.includes('laptop') || name.includes('macbook') || name.includes('dell')) {
    suggestedCategory = 'Laptop';
    suggestedName = 'Laptop Computer';
    confidenceScore = 94;
  } else if (name.includes('doc') || name.includes('pdf') || name.includes('paper') || name.includes('book')) {
    suggestedCategory = 'Documents';
    suggestedName = 'Notebook / Documents';
    detectedText = 'LECTURE NOTES SEMESTER 1';
    confidenceScore = 78;
  }

  // Parse potential names/ID numbers in text
  const matchId = file.name.match(/\d{5,10}/);
  if (matchId) {
    detectedText += ` ID: ${matchId[0]}`;
  }

  // Capitalize name
  suggestedName = suggestedName
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return {
    suggestedCategory,
    suggestedName,
    detectedText: detectedText.trim(),
    confidenceScore
  };
}

/**
 * Text similarity (Levenshtein distance ratio)
 */
function calculateStringSimilarity(s1: string, s2: string): number {
  const a = s1.toLowerCase().trim();
  const b = s2.toLowerCase().trim();
  if (a === b) return 1.0;
  if (a.length === 0 || b.length === 0) return 0.0;

  // Simple token matching overlap
  const tokensA = a.split(/\s+/);
  const tokensB = b.split(/\s+/);
  let overlap = 0;
  tokensA.forEach((token) => {
    if (tokensB.includes(token)) overlap++;
  });

  const overlapRatio = overlap / Math.max(tokensA.length, tokensB.length);

  // Levenshtein-like distance calculation for strings
  const matrix: number[][] = [];
  for (let i = 0; i <= a.length; i++) matrix[i] = [i];
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a.charAt(i - 1) === b.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  const distance = matrix[a.length][b.length];
  const distanceRatio = 1.0 - distance / Math.max(a.length, b.length);

  return Math.max(overlapRatio, distanceRatio);
}

/**
 * Core AI Matching Engine
 * Returns score (0-100) and specific parameter breakdowns
 */
export function calculateMatchScore(lost: LostItem, found: FoundItem): Omit<MatchResult, 'id' | 'status' | 'createdAt' | 'updatedAt'> {
  // 1. Name Match (Max 25%)
  const nameSim = calculateStringSimilarity(lost.name, found.detectedName);
  const nameScore = nameSim * 25;

  // 2. Category Match (Max 15%)
  const categoryScore = lost.category.toLowerCase() === found.category.toLowerCase() ? 15 : 0;

  // 3. Color Match (Max 10%)
  let colorScore = 0;
  if (lost.color.toLowerCase() === found.color.toLowerCase()) {
    colorScore = 10;
  } else {
    // Check if color mappings are close
    const colorL = STANDARD_COLORS.find(c => c.name.toLowerCase() === lost.color.toLowerCase());
    const colorF = STANDARD_COLORS.find(c => c.name.toLowerCase() === found.color.toLowerCase());
    if (colorL && colorF) {
      const rgbDist = Math.sqrt(
        Math.pow(colorL.r - colorF.r, 2) +
        Math.pow(colorL.g - colorF.g, 2) +
        Math.pow(colorL.b - colorF.b, 2)
      );
      // Max rgb distance is ~441. Convert distance to a score out of 10
      const distSim = Math.max(0, 1 - rgbDist / 350);
      colorScore = distSim * 8; // Max 8 points for close shades
    }
  }

  // 4. Campus Location Match (Max 15%)
  let locationScore = 0;
  // If found location includes lost campus location or building
  const foundLocStr = found.foundLocation.toLowerCase();
  const lostLoc = lost.location.campusLocation.toLowerCase();
  const lostBld = lost.location.building.toLowerCase();
  const lostFlr = lost.location.floor.toLowerCase();

  if (foundLocStr.includes(lostLoc)) locationScore += 5;
  if (foundLocStr.includes(lostBld)) locationScore += 5;
  if (foundLocStr.includes(lostFlr)) locationScore += 5;

  // 5. OCR Text Match (Max 10%)
  let ocrScore = 0;
  if (found.ocrText && found.ocrText.length > 0) {
    const ocrSim = calculateStringSimilarity(lost.description + " " + lost.name, found.ocrText);
    ocrScore = ocrSim * 10;
  }

  // 6. Image Similarity Match (Max 25%)
  // Since we don't have deep learning models in local CPU directly, we calculate color and visual structure similarity.
  // We use color matches and metadata hints to determine image similarity score
  let imageScore = 0;
  const sameColor = lost.color.toLowerCase() === found.color.toLowerCase();
  const sameCategory = lost.category.toLowerCase() === found.category.toLowerCase();
  
  if (sameCategory && sameColor) {
    imageScore = 25; // Highly likely similar visual setup
  } else if (sameCategory) {
    imageScore = 15; // Same object category, different color
  } else if (sameColor) {
    imageScore = 8; // Different category, same color
  }

  // Calculate total score
  const totalScore = Math.min(100, Math.round(nameScore + categoryScore + colorScore + locationScore + ocrScore + imageScore));

  return {
    lostItemId: lost.id,
    foundItemId: found.id,
    score: totalScore,
    breakdown: {
      nameMatch: Math.round(nameScore),
      categoryMatch: Math.round(categoryScore),
      colorMatch: Math.round(colorScore),
      locationMatch: Math.round(locationScore),
      ocrMatch: Math.round(ocrScore),
      imageMatch: Math.round(imageScore)
    }
  };
}
