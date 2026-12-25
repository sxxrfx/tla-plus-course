// My place: where the reader is, what they marked and what they missed.

//// a marked paragraph is found again in My place
await go('lesson/6'); await see('The two jugs'); await press('Mark paragraph 6.2', '.body'); await go('place'); await see('6.2'); await shot('place-1'); return text('main')
//// it leads back to the paragraph, and the mark can be taken away
await press(/6\.2$/); await see('The two jugs'); await press('Mark paragraph 6.2', '.body'); await go('place'); await see('Choose the number next to a paragraph')
//// the course opens where the reader stopped
await go('lesson/6'); await see('The two jugs'); document.getElementById('p5').scrollIntoView(); await sleep(200); await go('home'); await see('Carry on'); await shot('place-2'); await press('Carry on'); await see('The two jugs'); await sleep(200); return [location.hash, Math.round(document.getElementById('p5')?.getBoundingClientRect().top)]
