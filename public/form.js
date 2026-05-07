
(function() {
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? "").replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));

    window.addEventListener('DOMContentLoaded', () => {
        update();
        document.querySelectorAll('input, textarea').forEach(el => el.addEventListener('input', update));
    });

    function update() {
        const color = $("headingColor").value;
        $("livePreview").innerHTML = `
            <div style="border-left: 10px solid ${color}; padding-left: 25px; margin-bottom: 40px;">
                <h1 style="margin: 0; font-size: 32px; text-transform: uppercase;">${esc($("name").value) || "Jan Kowalski"}</h1>
                <p style="color: #666; font-size: 14px; margin-top: 5px;">
                    ${esc($("phone").value)} | ${esc($("email").value)} | ${esc($("city").value)}
                </p>
            </div>
            <div style="margin-bottom: 30px;">
                <h2 style="color: ${color}; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 5px; text-transform: uppercase;">Profil Zawodowy</h2>
                <div style="white-space: pre-wrap; line-height: 1.6;">${esc($("summary").value) || "Miejsce na Twój opis..."}</div>
            </div>
            <div style="margin-bottom: 30px;">
                <h2 style="color: ${color}; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 5px; text-transform: uppercase;">Doświadczenie</h2>
                <div style="white-space: pre-wrap; line-height: 1.6;">${esc($("experience").value) || "Opisz swoje doświadczenie..."}</div>
            </div>
            <div style="margin-bottom: 30px;">
                <h2 style="color: ${color}; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 5px; text-transform: uppercase;">Wykształcenie</h2>
                <div style="white-space: pre-wrap; line-height: 1.6;">${esc($("education").value)}</div>
            </div>
            <div>
                <h2 style="color: ${color}; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 5px; text-transform: uppercase;">Umiejętności</h2>
                <div style="white-space: pre-wrap; line-height: 1.6;">${esc($("languages").value)}</div>
            </div>
            <div style="margin-top: 60px; font-size: 10px; color: #aaa; border-top: 1px solid #eee; padding-top: 10px;">
                Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb niezbędnych do realizacji procesu rekrutacji.
            </div>
        `;
    }

    window.generatePDF = async function() {
        const btn = $("submitBtn");
        const status = $("statusMsg");
        if (!$("email").value || !$("name").value) { alert("Wypełnij imię i e-mail!"); return; }

        btn.disabled = true;
        status.innerText = "Generowanie pliku...";

        const opt = {
            margin: 0,
            filename: `CV_${$("name").value.replace(/\s+/g, '_')}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        try {
            await html2pdf().set(opt).from($("livePreview")).save();
            status.innerText = "Pobrano pomyślnie!";
            
            // Opcjonalne wysłanie info na serwer
            fetch('/api/send-cv', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: $("name").value, email: $("email").value })
            });
        } catch (e) {
            status.innerText = "Błąd generowania.";
        } finally {
            btn.disabled = false;
        }
    };
})();
