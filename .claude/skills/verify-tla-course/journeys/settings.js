// How the course looks.

//// Blackboard and Paper change the colours
await go('settings'); await press('Blackboard'); const dark = getComputedStyle(document.body).backgroundColor; await shot('settings-1'); await press('Paper'); const light = getComputedStyle(document.body).backgroundColor; ok('they differ', dark !== light); return [dark, light]
//// the text gets larger
const was = getComputedStyle(document.documentElement).getPropertyValue('--size'); await press('Large'); ok('larger', parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--size')) > parseFloat(was))
//// specs can be shown as they are typed
await press('As typed'); await go('lesson/13'); await see('The last ticket'); ok('typed signs', text('.bench .lines').includes('/\\')); await shot('settings-2'); await go('settings'); await press('Maths signs'); await go('lesson/13'); ok('maths signs', text('.bench .lines').includes('∧'))
//// drawings can stand still
await go('settings'); await press('No'); ok('still', document.documentElement.classList.contains('still'))
//// the choices are kept after closing and opening the course [reload]
ok('still paper, large and still', document.documentElement.dataset.look === 'light' && document.documentElement.classList.contains('still') && course.state().look.size === 21); return course.state().look
//// the page is dark before the script runs [reload]
await go('settings'); await press('Blackboard')
