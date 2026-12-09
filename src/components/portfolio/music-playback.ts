// The journal, record player, and seasonal background share one listening space.
export function playMusic(player: HTMLAudioElement) {
  document.querySelectorAll<HTMLAudioElement>('audio[data-portfolio-music]').forEach(other => {
    if (other !== player) other.pause();
  });
  return player.play();
}
