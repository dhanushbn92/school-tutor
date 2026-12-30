/** The robot's small CSS movements, switched off for reduced motion. Render once per page. */
export function MascotMotion() {
  return <style>{MOTION_CSS}</style>;
}

const MOTION_CSS = `
@keyframes mascot-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
@keyframes mascot-tilt { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2deg) } }
@keyframes mascot-bounce { 0%,100% { transform: translateY(0) } 35% { transform: translateY(-8px) } 60% { transform: translateY(0) } 78% { transform: translateY(-3px) } }
@keyframes mascot-sway { 0%,100% { transform: rotate(-2.5deg) } 50% { transform: rotate(2.5deg) } }
@keyframes mascot-jump { 0%,100% { transform: translateY(0) scale(1) } 45% { transform: translateY(-12px) scale(1.03) } }
@keyframes mascot-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.04) } }
@keyframes mascot-wiggle { 0%,100% { transform: rotate(0) } 15% { transform: rotate(-4deg) } 30% { transform: rotate(4deg) } 45% { transform: rotate(-3deg) } 60% { transform: rotate(3deg) } 75% { transform: rotate(0) } }
@keyframes mascot-pop { 0% { transform: scale(.92) } 55% { transform: scale(1.06) } 100% { transform: scale(1) } }
@keyframes mascot-blink { 0%,90%,100% { transform: scaleY(1) } 94% { transform: scaleY(.08) } }
@keyframes mascot-twinkle { 0%,100% { transform: scale(.6); opacity: .5 } 50% { transform: scale(1.1); opacity: 1 } }
@keyframes mascot-prop { 0% { transform: scale(.3); opacity: 0 } 70% { transform: scale(1.1); opacity: 1 } 100% { transform: scale(1); opacity: 1 } }
@keyframes mascot-ring { 0%,100% { transform: rotate(0) } 20% { transform: rotate(14deg) } 40% { transform: rotate(-12deg) } 60% { transform: rotate(8deg) } 80% { transform: rotate(-6deg) } }
.mascot-float { animation: mascot-float 3.2s ease-in-out infinite }
.mascot-float-slow { animation: mascot-float 4.4s ease-in-out infinite }
.mascot-tilt { animation: mascot-tilt 3.6s ease-in-out infinite; transform-origin: 50% 100% }
.mascot-bounce { animation: mascot-bounce .9s ease-out 2 }
.mascot-sway { animation: mascot-sway 2.4s ease-in-out infinite; transform-origin: 50% 100% }
.mascot-jump { animation: mascot-jump .85s ease-in-out infinite }
.mascot-pulse { animation: mascot-pulse 1.8s ease-in-out infinite; transform-origin: 50% 100% }
.mascot-wiggle { animation: mascot-wiggle 1.4s ease-in-out 2; transform-origin: 50% 100% }
.mascot-pop { animation: mascot-pop .45s ease-out 1; transform-origin: 50% 100% }
.mascot-blink { animation: mascot-blink 4.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center }
.mascot-twinkle { animation: mascot-twinkle 1.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center }
.mascot-prop-pop { animation: mascot-prop .5s ease-out 1; transform-box: fill-box; transform-origin: center }
.mascot-bell { animation: mascot-ring 1.2s ease-in-out 3; transform-origin: 0 -22px }
@media (prefers-reduced-motion: reduce) {
  .mascot-float, .mascot-float-slow, .mascot-tilt, .mascot-bounce, .mascot-sway, .mascot-jump,
  .mascot-pulse, .mascot-wiggle, .mascot-pop, .mascot-blink, .mascot-twinkle,
  .mascot-prop-pop, .mascot-bell { animation: none }
}
`;
