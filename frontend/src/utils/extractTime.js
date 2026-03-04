export function extractTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();

  const timeText = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const messageDayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDiff = Math.floor((todayStart - messageDayStart) / (1000 * 60 * 60 * 24));

  if (dayDiff === 0) {
    return timeText;
  }

  if (dayDiff === 1) {
    return "Yesterday";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
