/* Password screen for NDA projects, same as the Framer version.
   NOTE: like Framer's, this only hides the page in the browser. The images are still
   reachable by anyone who knows their address. For real protection see README.md.

   To set or change the password, get its SHA-256 hash and paste it between the quotes below.
   Windows PowerShell:
     [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes('yourpassword'))).Replace('-','').ToLower()
   Mac/Linux:  printf 'yourpassword' | sha256sum
   Leave it empty ('') to turn the password screen off. */
window.GATE_HASH = 'cb3ec10200d6e3a042eaee7910d9b7cce2ee8e1dd862677afc707d03434f1da1';

(function () {
  var hash = window.GATE_HASH;
  var root = document.documentElement;
  if (!hash || !window.crypto || !crypto.subtle) return;
  try { if (sessionStorage.getItem('unlocked') === hash) return; } catch (e) {}
  root.classList.add('locked');

  function sha256(text) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var gate = document.createElement('div');
    gate.className = 'gate';
    gate.innerHTML =
      '<form autocomplete="off">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15.5" r="1"/></svg>' +
      '<div>Enter password<br>to access the site</div>' +
      '<input type="password" placeholder="Enter password" aria-label="Password" required>' +
      '<button type="submit">Submit</button>' +
      '<div class="err" role="alert"></div></form>';
    document.body.appendChild(gate);
    var form = gate.querySelector('form'), input = gate.querySelector('input'), err = gate.querySelector('.err');
    input.focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sha256(input.value).then(function (h) {
        if (h === hash) {
          try { sessionStorage.setItem('unlocked', hash); } catch (e2) {}
          root.classList.remove('locked'); gate.remove();
        } else { err.textContent = 'Wrong password'; input.select(); }
      });
    });
  });
})();
