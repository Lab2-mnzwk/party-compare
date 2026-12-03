"use client";

export function OpenAll({ selector }: { selector: string }) {
  function setAll(open: boolean) {
    document.querySelectorAll<HTMLDetailsElement>(selector).forEach((element) => {
      element.open = open;
    });
  }

  return (
    <p className="open-all">
      <button type="button" onClick={() => setAll(true)}>
        すべて開く
      </button>
      <button type="button" onClick={() => setAll(false)}>
        すべて閉じる
      </button>
    </p>
  );
}
