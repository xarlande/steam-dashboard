<template>
  <div>
    <!-- Loading State (Hero Details) -->
    <section v-if="isLoading" class="mb-8">
      <UiCard class="bg-card border-border animate-pulse p-6 sm:p-8">
        <div class="flex flex-col items-center gap-6 md:flex-row">
          <UiSkeleton class="aspect-460/215 w-full rounded-xl md:w-55" />
          <div class="w-full flex-1 space-y-4">
            <UiSkeleton class="h-8 w-1/2 rounded-md" />
            <UiSkeleton class="h-4 w-1/4 rounded-md" />
            <UiSkeleton class="h-4 w-3/4 rounded-md pt-4" />
          </div>
        </div>
      </UiCard>
    </section>

    <!-- Loaded State: Hero Game Info -->
    <section v-else-if="!error" class="animate-fade-in mb-8">
      <UiCard>
        <UiCardContent class="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <!-- Banner & Name -->
          <div class="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <div
              class="border-border relative aspect-460/215 w-55 shrink-0 overflow-hidden rounded-xl border shadow-md"
            >
              <img
                :src="headerImgUrl"
                :alt="gameName"
                class="h-full w-full object-cover"
                @error="handleImageError"
              />
            </div>

            <div class="space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <UiBadge variant="secondary"> App ID: {{ appid }} </UiBadge>
                <UiButton
                  variant="outline"
                  size="sm"
                  class="h-6 rounded-md px-2.5 text-[11px] font-semibold transition-colors"
                  :class="
                    isGameHidden(Number(appid))
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400'
                      : 'border-border text-muted-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  "
                  @click="toggleGameHidden(Number(appid), gameName)"
                >
                  <EyeOffIcon
                    v-if="isGameHidden(Number(appid))"
                    class="mr-1.5 h-3 w-3 text-rose-500"
                  />
                  <EyeIcon v-else class="mr-1.5 h-3 w-3" />
                  <span>
                    {{
                      isGameHidden(Number(appid))
                        ? $t("analytics.hideFromAnalytics")
                        : $t("analytics.showInAnalytics")
                    }}
                  </span>
                </UiButton>
              </div>
              <h2
                class="text-foreground text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl"
              >
                {{ gameName }}
              </h2>
              <div
                class="text-muted-foreground flex flex-wrap items-center justify-center gap-4 pt-1 text-sm font-medium sm:justify-start"
              >
                <div class="flex items-center gap-1.5">
                  <ClockIcon class="text-muted-foreground h-4 w-4" />
                  <span
                    >{{ $t("game.completionProgress") }}:
                    <span class="text-foreground font-semibold">{{ unlockedCount }}</span> /
                    <span class="text-foreground font-semibold">{{ totalCount }}</span></span
                  >
                </div>
              </div>
            </div>
          </div>

          <!-- Achievements Progress (shadcn Progress) -->
          <div
            class="bg-muted/40 border-border flex min-w-37.5 shrink-0 flex-col items-center justify-center rounded-xl border p-4"
          >
            <span class="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">{{
              $t("game.unlockedLabel")
            }}</span>
            <span
              class="mt-1 bg-linear-to-br from-cyan-600 to-indigo-600 bg-clip-text text-3xl font-black tracking-tight text-transparent dark:from-cyan-400 dark:to-indigo-400"
            >
              {{ unlockedPercent }}%
            </span>
            <UiProgress :model-value="unlockedPercent" class="mt-3 w-full" />
          </div>
        </UiCardContent>
      </UiCard>
    </section>

    <!-- Easy Targets / The Next Achievements -->
    <GamesDetailNextAchievements
      v-if="!isLoading && !error && nextAchievements.length > 0"
      :next-achievements="nextAchievements"
    />

    <!-- If 100% Completed, show congratulations -->
    <section
      v-else-if="!isLoading && !error && achievements.length > 0 && nextAchievements.length === 0"
      class="animate-fade-in mb-8"
    >
      <UiCard
        class="border-emerald-500/20 bg-linear-to-r from-emerald-500/10 to-transparent shadow-xs dark:from-emerald-950/20"
      >
        <UiCardContent class="flex items-center gap-4 p-6">
          <span class="text-3xl select-none">🏆</span>
          <div>
            <h3
              class="text-base leading-snug font-extrabold text-emerald-600 dark:text-emerald-400"
            >
              {{ $t("game.congratsTitle") }}
            </h3>
            <p class="text-muted-foreground mt-0.5 text-xs font-medium">
              {{ $t("game.congratsDesc") }}
            </p>
          </div>
        </UiCardContent>
      </UiCard>
    </section>

    <!-- Main Content Block -->
    <section v-if="!isLoading && !error" class="animate-fade-in space-y-6">
      <!-- Filter Controls (Search + Tabs) -->
      <div
        class="bg-card border-border flex flex-col justify-between gap-4 rounded-xl border p-4 md:flex-row md:items-center"
      >
        <!-- Search in Achievements -->
        <div class="relative max-w-md flex-1">
          <span
            class="text-muted-foreground pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3"
          >
            <SearchIcon class="h-4.5 w-4.5" />
          </span>
          <UiInput
            type="text"
            v-model="searchQuery"
            :placeholder="$t('game.searchPlaceholder')"
            class="w-full pr-8 pl-9"
          />
          <UiButton
            v-if="searchQuery"
            variant="ghost"
            size="icon"
            @click="searchQuery = ''"
            class="absolute top-0 right-0 bottom-0"
          >
            <XIcon class="h-4 w-4" />
          </UiButton>
        </div>

        <!-- Tabs: All, Unlocked, Locked (shadcn tabs) -->
        <div class="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
          <span
            class="text-muted-foreground mr-2 shrink-0 text-xs font-semibold tracking-wider uppercase"
            >{{ $t("game.filterLabel") }}</span
          >
          <UiTabs v-model="filterBy" class="w-auto">
            <UiTabsList>
              <UiTabsTrigger :value="GameTypes.AchievementFilter.All"
                >{{ $t("game.filterAll") }} ({{ totalCount }})</UiTabsTrigger
              >
              <UiTabsTrigger :value="GameTypes.AchievementFilter.Unlocked"
                >{{ $t("game.filterUnlocked") }} ({{ unlockedCount }})</UiTabsTrigger
              >
              <UiTabsTrigger :value="GameTypes.AchievementFilter.Locked"
                >{{ $t("game.filterLocked") }} ({{ totalCount - unlockedCount }})</UiTabsTrigger
              >
            </UiTabsList>
          </UiTabs>
        </div>
      </div>

      <!-- Skeleton Grid while loading -->
      <div v-if="isLoading" class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <UiCard v-for="i in 6" :key="i" class="flex items-center gap-4 p-4">
          <UiSkeleton class="h-14 w-14 shrink-0 rounded-xl" />
          <div class="flex-1 space-y-2">
            <UiSkeleton class="h-4.5 w-1/3 rounded-md" />
            <UiSkeleton class="h-3 w-3/4 rounded-md" />
          </div>
        </UiCard>
      </div>

      <!-- Achievements Grid -->
      <div
        v-else-if="filteredAchievements.length > 0"
        class="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <GamesAchievementCard
          v-for="ach in filteredAchievements"
          :key="ach.apiname"
          :achievement="ach"
        />
      </div>

      <!-- Empty Grid/Search -->
      <UiCard v-else class="mx-auto max-w-md text-center">
        <UiCardContent>
          <div
            class="bg-card border-border text-muted-foreground mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl border"
          >
            <AlertCircleIcon class="h-8 w-8" />
          </div>
          <h3 class="text-base font-bold">{{ $t("game.noAchievements") }}</h3>
          <p class="text-muted-foreground mx-auto mt-1 max-w-xs text-xs">
            {{ $t("game.noAchievementsDesc") }}
          </p>
        </UiCardContent>
      </UiCard>
    </section>

    <!-- Global Error Alert / Back Action -->
    <section v-if="error" class="mx-auto max-w-2xl py-8">
      <UiAlert
        variant="destructive"
        class="border-destructive/20 bg-destructive/10 text-destructive-foreground p-6 shadow-lg"
      >
        <AlertCircleIcon class="h-5 w-5" />
        <div class="flex-1">
          <UiAlertTitle class="text-destructive mb-1 text-base leading-none font-extrabold">
            {{ $t("game.failedLoad") }}
          </UiAlertTitle>
          <UiAlertDescription class="leading-relaxed">
            <p class="mt-1">{{ error }}</p>
            <div class="mt-4 flex items-center gap-3">
              <UiButton variant="outline" as-child>
                <NuxtLink to="/"> &larr; {{ $t("game.returnBtn") }} </NuxtLink>
              </UiButton>
              <UiButton variant="outline" @click="refreshAchievements">
                {{ $t("game.retryBtn") }}
              </UiButton>
            </div>
          </UiAlertDescription>
        </div>
      </UiAlert>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import { refDebounced } from "@vueuse/core";
import { GameTypes } from "@/types";
import { ClockIcon, SearchIcon, XIcon, AlertCircleIcon, EyeIcon, EyeOffIcon } from "@lucide/vue";

definePageMeta({
  showBackButton: true,
});

const route = useRoute();
const appid = route.params.id as string;
const { locale } = useI18n();

const steamId = useStateSteamId();
const { isGameHidden, toggleGameHidden } = useAnalyticsExclusions();

const credentials = computed(() => ({
  steamId: steamId.value.trim(),
}));

const debouncedCredentials = refDebounced(credentials, 1000);

const achievementsAsyncData = await useAsyncData(
  `achievements-${appid}`,
  () => apiRepository.loadAchievements({ appid, lang: locale.value }),
  { watch: [debouncedCredentials] },
);

// Game stats computed from async data
const gameName = computed(() => achievementsAsyncData.data.value?.gameName || "Steam Game");
const achievements = computed(() => achievementsAsyncData.data.value?.achievements || []);
const totalCount = computed(() => achievementsAsyncData.data.value?.total_count || 0);
const unlockedCount = computed(() => achievementsAsyncData.data.value?.unlocked_count || 0);
const unlockedPercent = computed(() => achievementsAsyncData.data.value?.unlocked_percent || 0);

// System states
const isLoading = computed(() => achievementsAsyncData.status.value === "pending");
const error = computed(() => {
  if (achievementsAsyncData.error.value) {
    return achievementsAsyncData.error.value.message || "An unexpected error occurred.";
  }
  if (achievementsAsyncData.data.value?.success === false) {
    return achievementsAsyncData.data.value?.error || "Failed to retrieve achievements.";
  }
  if (totalCount.value === 0 && achievementsAsyncData.data.value?.success) {
    return "This game does not support Steam achievements or stats.";
  }
  return "";
});

const searchQuery = ref("");
const filterBy = ref<GameTypes.AchievementFilter>(GameTypes.AchievementFilter.All);

// Next locked achievements sorted by global unlock percentage
const nextAchievements = computed(() => {
  const locked = achievements.value.filter((a) => !a.achieved);
  // Sort by global_percent descending
  locked.sort((a, b) => (b.global_percent || 0) - (a.global_percent || 0));
  return locked.slice(0, 3);
});

// Compute standard Game capsule header
const headerImgUrl = computed(() => {
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;
});

function refreshAchievements() {
  achievementsAsyncData.refresh();
}

function handleImageError(event: Event) {
  const target = event.target as HTMLImageElement;
  if (target) {
    target.src =
      "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=460&h=215";
  }
}

const filteredAchievements = computed(() => {
  let list = [...achievements.value];

  // Filter by achievement type
  if (filterBy.value === GameTypes.AchievementFilter.Unlocked) {
    list = list.filter((a) => a.achieved);
  } else if (filterBy.value === GameTypes.AchievementFilter.Locked) {
    list = list.filter((a) => !a.achieved);
  }

  // Search query filter
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim();
    list = list.filter(
      (a) => a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q),
    );
  }

  return list;
});
</script>

<style scoped>
/* Custom scrollbar reset */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fade-in 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
</style>
