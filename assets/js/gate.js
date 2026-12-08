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
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 17v-2m0 0c.513 0 .929-.448.929-1s-.416-1-.929-1-.929.448-.929 1 .416 1 .929 1Zm5.573-5.761V9c0-3.314-2.495-6-5.573-6S6.427 5.686 6.427 9v.239m11.146 0C16.887 9 15.965 9 14.303 9H9.697c-1.662 0-2.584 0-3.27.239m11.146 0q.126.043.242.098c.951.45 1.684 1.307 2.021 2.366.253.793.176 1.794.02 3.795-.133 1.723-.2 2.584-.507 3.26-.41.901-1.119 1.604-1.987 1.969-.65.273-1.454.273-3.06.273H9.698c-1.605 0-2.408 0-3.06-.273-.867-.365-1.577-1.068-1.986-1.969-.308-.676-.374-1.537-.508-3.26-.154-2.001-.232-3.002.02-3.795.338-1.059 1.071-1.916 2.022-2.366q.117-.056.242-.098" fill="none"/></svg>' +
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
