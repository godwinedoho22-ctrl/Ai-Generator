import { GoogleGenAI } from "@google/genai";
import { AppConfig, MODELS } from "../types";

// Helper to sanitize filenames for download
export const sanitizeFilename = (prompt: string): string => {
  return prompt
    .replace(/[^a-z0-9]/gi, '_') // Replace non-alphanumeric with underscores
    .toLowerCase()
    .slice(0, 50); // Limit length
};

export const generateImage = async (
  prompt: string,
  config: AppConfig
): Promise<string> => {
  try {
    // Determine API Key strategy
    if (config.isHighQuality) {
      // @ts-ignore
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        // @ts-ignore
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          // @ts-ignore
          await window.aistudio.openSelectKey();
        }
      }
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const modelName = config.isHighQuality ? MODELS.HQ : MODELS.FAST;

    // Construct the parts
    const parts: any[] = [];

    // 1. Add Reference Image if exists
    if (config.referenceImage) {
      // Expecting referenceImage to be "data:image/png;base64,..."
      const [meta, data] = config.referenceImage.split(',');
      const mimeType = meta.match(/:(.*?);/)?.[1] || 'image/png';
      
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: data
        }
      });
    }

    // 2. Construct Text Prompt with Style Injection
    let finalPrompt = prompt;
    if (config.stylePrompt && config.stylePrompt.trim()) {
      finalPrompt = `Style Guide: ${config.stylePrompt.trim()}\n\nImage Request: ${prompt}`;
    }

    parts.push({ text: finalPrompt });

    // Prepare Image Config
    const imageConfig: any = {
      aspectRatio: config.aspectRatio,
    };
    
    // Only add imageSize if using the Pro model
    if (config.isHighQuality) {
        imageConfig.imageSize = config.imageSize || '1K';
    }

    const reqConfig: any = {
        imageConfig: imageConfig,
    };

    if (config.isHighQuality && config.seed !== undefined) {
        reqConfig.seed = config.seed;
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: parts }],
      config: reqConfig,
    });

    // Check Prompt Feedback (common cause for "no candidates" or blocked generation)
    if (response.promptFeedback?.blockReason) {
        throw new Error(`Generation blocked: ${response.promptFeedback.blockReason}`);
    }

    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No candidates returned from Gemini.");
    }
    
    const candidate = candidates[0];
    
    // Check for safety stop at candidate level
    if (candidate.finishReason === 'SAFETY') {
        throw new Error("Generation blocked by safety filters.");
    }
    
    if (candidate.finishReason === 'RECITATION') {
        throw new Error("Generation blocked due to recitation check.");
    }

    // Handle missing content
    if (!candidate.content) {
        // If finishReason is STOP but no content, it's an API anomaly.
        throw new Error(`Model returned no content. Finish Reason: ${candidate.finishReason}`);
    }

    const resParts = candidate.content.parts;

    // Look for Image in parts
    if (resParts) {
      for (const part of resParts) {
        if (part.inlineData && part.inlineData.data) {
          const mimeType = part.inlineData.mimeType || 'image/png';
          return `data:${mimeType};base64,${part.inlineData.data}`;
        }
      }
    }

    // Fallback: Check for Text (Refusal)
    let errorMessage = "No image data found in response.";
    let modelText = "";
    
    if (resParts) {
      modelText = resParts
        .filter((p: any) => p.text)
        .map((p: any) => p.text)
        .join(' ')
        .trim();
    }
    
    if (modelText) {
        errorMessage = `Gemini Refused: ${modelText}`;
    } else {
        // If no image and no text, append debug info
        errorMessage += ` (Finish: ${candidate.finishReason}, Parts: ${resParts?.length || 0})`;
    }

    throw new Error(errorMessage);

  } catch (error: any) {
    console.error("Gemini Image Generation Error:", error);
    // Propagate the specific error message
    throw new Error(error.message || "Unknown error during generation");
  }
};

// -- Audio Utilities --

// Convert Base64 string to Uint8Array
const base64ToUint8Array = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// Convert raw PCM 16-bit to WAV Blob
const pcm16ToWavBlob = (pcmData: Uint8Array, sampleRate: number = 24000): Blob => {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmData.length;
  const fileSize = 36 + dataSize;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // file length
  view.setUint32(4, fileSize, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw)
  view.setUint16(20, 1, true);
  // channel count
  view.setUint16(22, numChannels, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, byteRate, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, blockAlign, true);
  // bits per sample
  view.setUint16(34, bitsPerSample, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, dataSize, true);

  // Write PCM data
  const pcmBytes = new Uint8Array(buffer, 44);
  pcmBytes.set(pcmData);

  return new Blob([buffer], { type: 'audio/wav' });
};

const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};

export const generateSpeech = async (text: string, voiceName: string): Promise<Blob> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: MODELS.TTS,
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No candidates returned from Gemini.");
    }

    const audioPart = candidates[0].content?.parts?.[0];
    if (!audioPart || !audioPart.inlineData || !audioPart.inlineData.data) {
       throw new Error("No audio data found in response.");
    }

    const pcmData = base64ToUint8Array(audioPart.inlineData.data);
    
    // Gemini TTS usually returns 24kHz audio
    const wavBlob = pcm16ToWavBlob(pcmData, 24000);
    return wavBlob;

  } catch (error: any) {
    console.error("Gemini TTS Error:", error);
    throw new Error(error.message || "Unknown error during speech generation");
  }
};

// -- Video Utilities (Veo) --

export const generateVideoTutorial = async (topic: string, config: AppConfig): Promise<string> => {
  try {
    // 1. Ensure user has selected a paid API key for Veo
    // @ts-ignore
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
      // @ts-ignore
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      }
    }

    // Re-initialize with potentially new key
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const duration = config.videoDuration || 5;
    const prompt = `A high-quality 3D animated video tutorial showing a modern software interface. The video visualizes the following concept: ${topic}. Tech, futuristic, 4k, clean UI, smooth animation. Length: ${duration} seconds.`;

    let operation = await ai.models.generateVideos({
      model: MODELS.VIDEO,
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: config.videoResolution || '1080p',
        aspectRatio: config.videoAspectRatio || '16:9'
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // 5s interval
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation completed but no URI was returned.");

    // Fetch the video content
    const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    if (!response.ok) throw new Error("Failed to download video content");
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);

  } catch (error: any) {
    console.error("Gemini Video Error:", error);
    // Handle "Requested entity was not found" specifically if needed for key reset
    if (error.message && error.message.includes("Requested entity was not found")) {
        // @ts-ignore
        if (window.aistudio && window.aistudio.openSelectKey) {
             // @ts-ignore
            await window.aistudio.openSelectKey();
            throw new Error("API Key issue. Please re-select your key and try again.");
        }
    }
    throw new Error(error.message || "Unknown error during video generation");
  }
};