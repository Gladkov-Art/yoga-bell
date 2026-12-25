import '../sounds.js';
import {readPlan, totalSeconds} from '../timer/presets.js';

const form = document.querySelector('form');
function updateTotal() {
  const seconds = totalSeconds(readPlan(new FormData(form)));
  form.querySelector('output').value = Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' sec';
}
form.addEventListener('change', updateTotal);
window.addEventListener('pageshow', updateTotal);
updateTotal();
form.querySelector('.total').hidden = false;
