export const themeStorageKey = "nds-theme";

/** Runs before first paint so the stored or system theme never flashes, and marks the document's
 *  language and direction from the path, which keeps the shell identical for every route. */
export const themeScript = `(function(){var t=null;try{t=localStorage.getItem("${themeStorageKey}")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;var p=location.pathname.split("/").filter(Boolean);var l=p[1];if(l==="ar"||l==="en"){document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr"}})()`;
