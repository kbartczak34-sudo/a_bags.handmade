(() => {
  const tools = document.getElementById("share-tools");
  const field = tools?.parentElement?.querySelector("input");
  if (!(field instanceof HTMLInputElement)) return;
  const status = document.createElement("span");
  status.setAttribute("role", "status");

  function addAction(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", action);
    tools.append(button);
  }

  function selectLink() {
    field.focus();
    field.select();
    status.textContent = "Link zaznaczony. Możesz go skopiować.";
  }

  addAction("Kopiuj link", async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = "Skopiowano link do modelu.";
    } catch {
      selectLink();
    }
  });

  if (typeof navigator.share === "function") {
    addAction("Udostępnij…", async () => {
      try {
        await navigator.share({ title: document.title, url: field.value });
      } catch (error) {
        if (error.name !== "AbortError") selectLink();
      }
    });
  }
  tools.append(status);
})();
