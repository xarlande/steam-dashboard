<template>
  <UiDialog v-model:open="isOpen">
    <UiDialogContent class="sm:max-w-lg">
      <UiDialogHeader>
        <div class="flex items-center gap-3">
          <ShieldIcon class="h-10 w-10 text-cyan-600 dark:text-cyan-400" />
          <div>
            <UiDialogTitle class="text-lg font-bold">
              {{ $t("index.credentials.title") }}
            </UiDialogTitle>
            <UiDialogDescription class="text-muted-foreground mt-0.5 text-xs">
              {{ $t("index.credentials.description") }}
            </UiDialogDescription>
          </div>
        </div>
      </UiDialogHeader>

      <div class="mt-2 space-y-5">
        <!-- Steam ID / Profile URL Input -->
        <div>
          <UiLabel
            for="dialog-steamId"
            class="text-muted-foreground mb-2 block text-xs font-semibold tracking-wider uppercase"
          >
            {{ $t("index.credentials.steamIdOrUrl") }}
          </UiLabel>
          <div class="relative">
            <UiInput
              id="dialog-steamId"
              v-model="localSteamId"
              type="text"
              :placeholder="$t('index.credentials.steamIdOrUrlPlaceholder')"
              class="pr-9"
              :class="{
                'border-emerald-500/60 focus-visible:ring-emerald-500/30':
                  resolveStatus === 'success',
                'border-rose-500/60 focus-visible:ring-rose-500/30': resolveStatus === 'error',
              }"
            />
            <!-- Resolving spinner -->
            <div
              v-if="isResolving"
              class="pointer-events-none absolute inset-y-0 right-3 flex items-center"
            >
              <Loader2Icon class="text-muted-foreground h-4 w-4 animate-spin" />
            </div>
            <!-- Resolved icon -->
            <div
              v-else-if="resolveStatus === 'success'"
              class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-emerald-500"
            >
              <CheckCircle2Icon class="h-4 w-4" />
            </div>
            <!-- Error icon -->
            <div
              v-else-if="resolveStatus === 'error'"
              class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-rose-500"
            >
              <AlertCircleIcon class="h-4 w-4" />
            </div>
          </div>

          <!-- Status badge / message -->
          <div
            v-if="resolveStatus === 'success'"
            class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
          >
            <span class="font-bold">Steam ID:</span>
            <span>{{ resolvedSteamId }}</span>
          </div>
          <div
            v-else-if="resolveStatus === 'error'"
            class="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            {{ resolveMessage }}
          </div>
          <p v-else class="text-muted-foreground/80 mt-1.5 text-[11px] leading-normal">
            {{ $t("index.credentials.steamIdOrUrlHelp") }}
          </p>
        </div>

        <!-- Import / Export row -->
        <div class="flex items-center gap-3 pt-2">
          <!-- Export Button -->
          <UiButton variant="outline" class="flex-1" size="sm" @click="exportSettings">
            <UploadIcon class="mr-1.5 h-3.5 w-3.5" />
            {{ $t("index.credentials.exportSettings") }}
          </UiButton>

          <!-- Import Button -->
          <UiButton variant="outline" class="flex-1" size="sm" @click="triggerImport">
            <DownloadIcon class="mr-1.5 h-3.5 w-3.5" />
            {{ $t("index.credentials.importSettings") }}
          </UiButton>

          <!-- Hidden file input for import -->
          <input
            ref="importFileInput"
            type="file"
            accept=".json,application/json"
            class="hidden"
            @change="handleImportFile"
          />
        </div>

        <!-- Save / Reset actions -->
        <div class="border-border/60 flex items-center justify-between gap-3 border-t pt-4">
          <UiButton variant="ghost" size="sm" @click="handleClear">
            <Trash2Icon class="mr-1.5 h-4 w-4 shrink-0" />
            {{ $t("common.reset") }}
          </UiButton>

          <UiButton size="sm" :disabled="isResolving" @click="handleSave">
            <Loader2Icon v-if="isResolving" class="mr-1.5 h-4 w-4 shrink-0 animate-spin" />
            <CheckIcon v-else class="mr-1.5 h-4 w-4 shrink-0" />
            {{ $t("common.save") }}
          </UiButton>
        </div>
      </div>
    </UiDialogContent>
  </UiDialog>
</template>

<script lang="ts" setup>
import { useTemplateRef } from "vue";
import {
  ShieldIcon,
  UploadIcon,
  DownloadIcon,
  Trash2Icon,
  CheckIcon,
  Loader2Icon,
  CheckCircle2Icon,
  AlertCircleIcon,
} from "@lucide/vue";

const isOpen = defineModel<boolean>("open");

const importFileInputRef = useTemplateRef("importFileInput");

const {
  localSteamId,
  resolvedSteamId,
  isResolving,
  resolveStatus,
  resolveMessage,
  saveSettings,
  clearSettings,
  exportSettings,
  importSettingsFile,
} = useSettings(isOpen);

async function handleSave() {
  const ok = await saveSettings();
  if (ok) {
    isOpen.value = false;
  }
}

function handleClear() {
  clearSettings();
  isOpen.value = false;
}

function triggerImport() {
  importFileInputRef.value?.click();
}

function handleImportFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) {
    importSettingsFile(file);
  }
  (event.target as HTMLInputElement).value = "";
}
</script>
