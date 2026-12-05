export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error.issues[0]?.message || "Invalid request data"
      });
    }
    if (source === "body") req.body = result.data;
    else req[`validated${source[0].toUpperCase()}${source.slice(1)}`] = result.data;
    next();
  };
}
