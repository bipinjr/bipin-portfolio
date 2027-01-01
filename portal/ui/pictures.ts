// The moving picture of the island for each area. To change one: put the files in public/video/places/
// and change the two lines here. Nothing else needs to change.
//   still  a wide 16:9 picture, shown first and wherever motion is turned off
//   video  a silent loop of the same view, about 2 MB or less
// `at` is the part that stays in view when the picture is cropped. All three use the home page's island for now.

export type Scene = { still: string; video?: string; at: string }
const island: Scene = { still: '/images/places/island.webp', video: '/video/island-loop-light.mp4', at: '60% 50%' }

export const SCENES = {
  'client-login': island,
  'client-dashboard': island,
  admin: { ...island, at: '76% 40%' },
} satisfies Record<string, Scene>
