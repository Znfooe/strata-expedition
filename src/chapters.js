export const chapters = [
  {
    name: 'Ascent', image: '/ascent.webp',
    story: 'At the summit, I watched the rings\ncast a second shadow on the snow.',
    alt: 'A hiker in orange on a mountain ridge beneath a giant blue planet and its rings.'
  },
  {
    name: 'Surge', image: '/surge.webp',
    story: 'The moon cracked open. By morning,\nthe tide had swallowed the trail.',
    alt: 'A wave breaks beneath a fractured ice moon as the traveler stands on the shore.'
  },
  {
    name: 'Umbra', image: '/umbra.webp',
    story: 'I followed my footprints to the place\nwhere light bends back on itself.',
    alt: 'Footprints cross a dune toward a black hole surrounded by arcs of golden light.'
  }
]

export async function preload(plates, report) {
  let count = 0
  const tick = () => report(++count / (plates.length+1))
  const jobs = plates.map(async (img, i) => {
    img.src = chapters[i].image
    await img.decode()
  })
  jobs.push(document.fonts?.ready ?? Promise.resolve())
  let timeout
  await Promise.race([
    Promise.allSettled(jobs.map(job => job.finally(tick))),
    new Promise(resolve => { timeout = setTimeout(resolve, 9000) })
  ])
  clearTimeout(timeout)
  report(1)
}
