/** Âm thanh tạo bằng Web Audio, không cần file */
const SOUNDS = { start: [523, 659, 784], answer: [880], tick: [440], reveal: [659, 988], win: [523, 659, 784, 1047] }
let context: AudioContext | undefined

export function playSound(name: keyof typeof SOUNDS) {
  try {
    context ??= new AudioContext()
    void context.resume()
    SOUNDS[name].forEach((frequency, i) => {
      const start = context!.currentTime + i * 0.12
      const osc = context!.createOscillator()
      const gain = context!.createGain()
      osc.frequency.value = frequency
      gain.gain.setValueAtTime(0.12, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18)
      osc.connect(gain).connect(context!.destination)
      osc.start(start)
      osc.stop(start + 0.2)
    })
  } catch { /* máy không phát được âm thì bỏ qua */ }
}
