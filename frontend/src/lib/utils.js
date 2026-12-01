import { clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge doit connaître nos tokens, sinon il confond par exemple
// `text-title` (taille) avec `text-ink` (couleur) et supprime l'un des deux.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['micro', 'caption', 'body', 'lead', 'heading', 'logo', 'figure', 'title', 'stat'],
      radius: ['tag', 'control', 'card'],
      spacing: ['page', 'card', 'card-sm', 'gutter', 'section', 'control-sm', 'control', 'control-lg', 'sidebar'],
    },
  },
})

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
