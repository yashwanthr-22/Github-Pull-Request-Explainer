const IGNORED_PATTERNS = [
  /package-lock\.json$/,
  /yarn\.lock$/,
  /pnpm-lock\.yaml$/,
  /\.svg$/,
  /\.png$/,
  /\.jpe?g$/,
  /\.gif$/,
  /\.ico$/,
  /\.min\.js$/,
  /\.min\.css$/,
  /\.map$/,
];

const MAX_DIFF_CHARS = 60000;

export function cleanDiff(rawDiff) {
  // Split the raw diff into individual file chunks
  const fileChunks = rawDiff.split(/^diff --git /m).filter(Boolean);

  const keptChunks = [];
  const skippedFiles = [];

  for (const chunk of fileChunks) {
    // First line looks like: "a/src/App.jsx b/src/App.jsx"
    const firstLine = chunk.split("\n")[0] || "";
    const match = firstLine.match(/ b\/(.+)$/);
    const fileName = match ? match[1].trim() : "unknown";

    const isNoisy = IGNORED_PATTERNS.some((pattern) => pattern.test(fileName));

    if (isNoisy) {
      skippedFiles.push(fileName);
    } else {
      keptChunks.push("diff --git " + chunk);
    }
  }

  let cleanedDiff = keptChunks.join("\n");
  let wasTruncated = false;

  if (cleanedDiff.length > MAX_DIFF_CHARS) {
    cleanedDiff = cleanedDiff.slice(0, MAX_DIFF_CHARS);
    wasTruncated = true;
  }

  return {
    cleanedDiff,
    totalFiles: fileChunks.length,
    keptFiles: keptChunks.length,
    skippedFiles,
    wasTruncated,
  };
}