const useColor = !process.env.NO_COLOR;

const ANSI = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

const paint = (color, text) =>
  useColor ? `${color}${text}${ANSI.reset}` : text;

const getMethodColor = (method) => {
  switch (method) {
    case "GET":
      return ANSI.cyan;
    case "POST":
      return ANSI.green;
    case "PUT":
    case "PATCH":
      return ANSI.yellow;
    case "DELETE":
      return ANSI.red;
    default:
      return ANSI.blue;
  }
};

const getStatusColor = (status) => {
  if (status >= 500) return ANSI.red;
  if (status >= 400) return ANSI.yellow;
  if (status >= 300) return ANSI.cyan;
  return ANSI.green;
};

const formatTime = () =>
  new Date().toISOString().replace("T", " ").slice(0, 19);


export const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;
    const status = res.statusCode;

    const time = paint(ANSI.gray, formatTime());
    const method = paint(
      `${ANSI.bold}${getMethodColor(req.method)}`,
      req.method.padEnd(6),
    );
    const statusText = paint(`${ANSI.bold}${getStatusColor(status)}`, `${status}`);
    const durationColor = durationMs >= 500 ? ANSI.yellow : ANSI.gray;
    const duration = paint(durationColor, `${durationMs.toFixed(1)}ms`);
    const meta = paint(
      ANSI.gray,
      `ip=${req.ip}${req.user?.id ? ` user=${req.user.id}` : ""}`,
    );

    const line = `${time}  ${method} ${req.originalUrl}  ${statusText}  ${duration}  ${meta}`;

    if (status >= 500) {
      console.error(line);
    } else if (status >= 400) {
      console.warn(line);
    } else {
      console.log(line);
    }
  });

  next();
};
