import { ref, watch, type Ref } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { useI18n } from "vue-i18n";
import { toast } from "vue-sonner";

export function useSettings(isOpen: Ref<boolean | undefined>) {
  const { t, locale } = useI18n();

  // Cookie instances
  const cookieSteamId = useStateSteamId();

  // Local form states
  const localSteamId = ref("");
  const resolvedSteamId = ref("");
  const isResolving = ref(false);
  const resolveStatus = ref<"idle" | "success" | "error">("idle");
  const resolveMessage = ref("");

  const resolveInput = async (val: string) => {
    const input = val.trim();
    if (!input) {
      resolvedSteamId.value = "";
      resolveStatus.value = "idle";
      resolveMessage.value = "";
      return;
    }

    // 1. Direct 17-digit numeric ID
    if (/^[0-9]{17}$/.test(input)) {
      resolvedSteamId.value = input;
      resolveStatus.value = "success";
      resolveMessage.value = input;
      return;
    }

    // 2. Profile URL with 17-digit numeric ID
    const profilesMatch = input.match(/profiles\/([0-9]{17})/);
    if (profilesMatch?.[1]) {
      resolvedSteamId.value = profilesMatch[1];
      resolveStatus.value = "success";
      resolveMessage.value = profilesMatch[1];
      return;
    }

    // 3. Custom URL or vanity name -> query server resolver
    isResolving.value = true;
    try {
      const res = await $fetch<{
        success: boolean;
        steamId?: string;
        vanity?: string;
        error?: string;
      }>("/api/steam/resolve", {
        params: { input },
      });

      if (res.success && res.steamId) {
        resolvedSteamId.value = res.steamId;
        resolveStatus.value = "success";
        resolveMessage.value = res.vanity ? `${res.vanity} (${res.steamId})` : res.steamId;
      } else {
        resolvedSteamId.value = "";
        resolveStatus.value = "error";
        resolveMessage.value = res.error || t("index.credentials.profileNotFound");
      }
    } catch {
      resolvedSteamId.value = "";
      resolveStatus.value = "error";
      resolveMessage.value = t("index.credentials.resolveError");
    } finally {
      isResolving.value = false;
    }
  };

  const debouncedResolve = useDebounceFn((val: string) => {
    resolveInput(val);
  }, 400);

  watch(localSteamId, (newVal) => {
    debouncedResolve(newVal);
  });

  // Initialize on open
  watch(
    isOpen,
    (newVal) => {
      if (newVal) {
        localSteamId.value = cookieSteamId.value || "";
        if (localSteamId.value) {
          resolveInput(localSteamId.value);
        } else {
          resolveStatus.value = "idle";
          resolveMessage.value = "";
          resolvedSteamId.value = "";
        }
      }
    },
    { immediate: true },
  );

  async function saveSettings(): Promise<boolean> {
    const input = localSteamId.value.trim();
    if (!input) {
      cookieSteamId.value = "";
      toast.success(t("common.savedSuccessfully"));
      return true;
    }

    // If resolution hasn't run or is pending, run it directly
    if (isResolving.value || (!resolvedSteamId.value && resolveStatus.value !== "error")) {
      await resolveInput(input);
    }

    if (resolveStatus.value === "error" || !resolvedSteamId.value) {
      toast.error(resolveMessage.value || t("index.credentials.profileNotFound"));
      return false;
    }

    cookieSteamId.value = resolvedSteamId.value;
    toast.success(t("common.savedSuccessfully"));
    return true;
  }

  function clearSettings() {
    localSteamId.value = "";
    resolvedSteamId.value = "";
    resolveStatus.value = "idle";
    resolveMessage.value = "";
    cookieSteamId.value = "";
    toast.success(t("common.resetSuccessfully"));
  }

  function exportSettings() {
    const currentSteamId =
      resolvedSteamId.value || localSteamId.value.trim() || cookieSteamId.value || "";

    const settings = {
      exportedAt: new Date().toISOString(),
      steam_game_categories: useStateManualCategories().value,
      steam_hidden_analytics_games: useStateHiddenAnalyticsGames().value,
      steam_id: currentSteamId,
      steam_language: locale.value,
      version: 1,
    };

    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `steam-dashboard-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("index.credentials.exportSuccess"));
  }

  function importSettingsFile(file: File) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const raw = e.target?.result as string;
        const data = JSON.parse(raw);

        if (typeof data !== "object" || data === null) {
          throw new Error("Not an object");
        }

        if (data.steam_id !== undefined) {
          const val = String(data.steam_id);
          cookieSteamId.value = val;
          localSteamId.value = val;
          resolveInput(val);
        }

        if (
          data.steam_hidden_analytics_games &&
          typeof data.steam_hidden_analytics_games === "object"
        ) {
          useStateHiddenAnalyticsGames().value = data.steam_hidden_analytics_games;
        }

        toast.success(t("index.credentials.importSuccess"));
      } catch {
        toast.error(t("index.credentials.importError"));
      }
    };
    reader.onerror = () => toast.error(t("index.credentials.importFileError"));
    reader.readAsText(file);
  }

  return {
    localSteamId,
    resolvedSteamId,
    isResolving,
    resolveStatus,
    resolveMessage,
    saveSettings,
    clearSettings,
    exportSettings,
    importSettingsFile,
  };
}
