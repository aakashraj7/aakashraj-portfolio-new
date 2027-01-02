// One entry per memory. To add an event: put 1.webp, 2.webp … in public/media/<id>/,
// upload its two films to Cloudinary and add it here.
export const photo = (id, n) => `/media/${id}/${n}.webp`

// films are served by Cloudinary, which compresses them on the way (f_auto,q_auto)
const film = (file) => `https://res.cloudinary.com/dvsr6htve/video/upload/f_auto,q_auto/${file}.mp4`

export const events = [
  {
    id: 'cipher-cop',
    name: 'CipherCop 2026',
    result: 'Finalist',
    place: 'Hyderabad',
    when: '30 Nov – 1 Dec 2026',
    text: 'National finals of a hackathon on AI for public safety and resilience.',
    // how many pictures: 1.webp is the cover, the rest flip past under a mouse
    photos: 5,
    video: { wide: film('v1798909545/cipher-cop-wide'), tall: film('v1798909552/cipher-cop-tall') },
  },
]
