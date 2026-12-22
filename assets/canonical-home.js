if (/\/index\.html$/i.test(window.location.pathname)) {
  const canonicalPath = window.location.pathname.replace(/index\.html$/i, "");
  window.location.replace(
    `${canonicalPath}${window.location.search}${window.location.hash}`
  );
}
