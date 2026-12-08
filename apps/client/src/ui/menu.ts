// Menú de ajustes y pantalla de pausa.

import { calibrateGyro, disableGyro, enableGyro } from "../input/gyro";
import { TOUCH } from "@derrape/shared";
import { fluidez } from "../input/fluidez";
import { saveSettings, settings } from "./settings";

export function setupMenu(onPauseChange: (paused: boolean) => void) {
  const menu = document.querySelector<HTMLDivElement>("#menu")!;
  const pause = document.querySelector<HTMLDivElement>("#pause")!;
  const note = document.querySelector<HTMLParagraphElement>("#gyro-note")!;
  const fps = document.querySelector<HTMLDivElement>("#fps")!;
  const calibrate = document.querySelector<HTMLButtonElement>("#gyro-calibrate")!;

  const metrics = document.querySelector<HTMLDivElement>("#fluidez")!;
  const range = menu.querySelector<HTMLSelectElement>("#steer-range")!;
  const applyFps = () => {
    fps.hidden = !settings.showFps;
    metrics.hidden = !settings.showMetrics;
  };
  applyFps();
  // La sensibilidad guardada se aplica al arrancar; el panel de depuración (F1) puede seguir tocándola en vivo.
  TOUCH.steerRange = settings.steerRange;
  range.value = String(settings.steerRange);
  range.addEventListener("change", () => {
    settings.steerRange = Number(range.value);
    TOUCH.steerRange = settings.steerRange;
    saveSettings();
  });

  const syncGyroUi = () => {
    calibrate.hidden = !settings.gyro;
    document.body.classList.toggle("gyro", settings.gyro);
  };

  for (const input of menu.querySelectorAll<HTMLInputElement>("input[data-setting]")) {
    const key = input.dataset.setting as "gyro" | "showFps" | "showMetrics";
    input.checked = settings[key];
    input.addEventListener("change", async () => {
      if (key === "gyro") {
        note.textContent = "";
        if (input.checked) {
          const error = await enableGyro();
          if (error) {
            note.textContent = error;
            input.checked = false;
          }
        } else {
          disableGyro();
        }
      }
      settings[key] = input.checked;
      if (key === "showMetrics" && input.checked) fluidez.reset();
      saveSettings();
      applyFps();
      syncGyroUi();
    });
  }
  // El giroscopio no se puede reactivar solo al recargar (iOS exige un toque).
  if (settings.gyro) {
    settings.gyro = false;
    menu.querySelector<HTMLInputElement>('input[data-setting="gyro"]')!.checked = false;
  }
  syncGyroUi();
  calibrate.addEventListener("click", () => calibrateGyro());

  const open = () => {
    menu.hidden = false;
    onPauseChange(true);
  };
  const close = () => {
    menu.hidden = true;
    onPauseChange(false);
  };
  document.querySelector("#btn-menu")!.addEventListener("click", open);
  document.querySelector("#menu-close")!.addEventListener("click", close);

  // Pausa al cambiar de app; se sigue con un toque. Online no hay pausa: los demás siguen corriendo.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && menu.hidden && !document.body.classList.contains("online")) {
      pause.hidden = false;
      onPauseChange(true);
    }
  });
  pause.addEventListener("click", () => {
    pause.hidden = true;
    onPauseChange(false);
  });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") (menu.hidden ? open : close)();
  });
}
