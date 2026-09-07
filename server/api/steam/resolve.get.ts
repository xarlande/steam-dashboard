import { defineEventHandler, getQuery } from "h3";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const rawInput = ((query.input as string) || "").trim();

  if (!rawInput) {
    return {
      success: false,
      error: "No input provided",
    };
  }

  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      error: "Missing server STEAM_API_KEY",
    };
  }

  // 1. Direct 17-digit numeric Steam64 ID (e.g. 76561198034567890)
  if (/^[0-9]{17}$/.test(rawInput)) {
    return {
      success: true,
      steamId: rawInput,
      type: "steamid",
    };
  }

  // 2. URL containing /profiles/{17_digits}
  const profilesMatch = rawInput.match(/profiles\/([0-9]{17})/);
  if (profilesMatch?.[1]) {
    return {
      success: true,
      steamId: profilesMatch[1],
      type: "profile_url",
    };
  }

  // 3. URL containing /id/{vanity_name} or plain vanity name
  let vanity = "";
  const vanityUrlMatch = rawInput.match(/id\/([a-zA-Z0-9_.-]+)/);
  if (vanityUrlMatch?.[1]) {
    vanity = vanityUrlMatch[1];
  } else if (/^[a-zA-Z0-9_.-]{2,32}$/.test(rawInput)) {
    vanity = rawInput;
  }

  if (vanity) {
    try {
      const data: any = await steamApiRepository.resolveVanityURL(apiKey, vanity);
      if (data?.response?.success === 1 && data?.response?.steamid) {
        return {
          success: true,
          steamId: data.response.steamid,
          vanity,
          type: "vanity",
        };
      }

      return {
        success: false,
        error: "Profile not found in Steam",
      };
    } catch (err: any) {
      console.error("ResolveVanityURL error:", err);
      return {
        success: false,
        error: "Failed to resolve profile through Steam API",
      };
    }
  }

  return {
    success: false,
    error: "Invalid profile URL or Steam ID format",
  };
});
