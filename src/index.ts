import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import * as QRCode from "qrcode";

import staticToDynamic from "./lib/convert";
import verifyCRC from "./lib/verify-crc";

const app = new Hono();

app.use(logger());
app.use(cors());
app.use(secureHeaders());

app.onError((err, c) => {
  console.error(`[Error] ${err.message}`);
  return c.json(
    {
      success: false,
      message: "Internal Server Error",
      error: err.message,
    },
    500,
  );
});

app.notFound((c) => {
  return c.json(
    {
      success: false,
      message: "Endpoint not found",
    },
    404,
  );
});

app.get("/", (c) => {
  return c.json({
    success: true,
    message: "QRIS Static to Dynamic API is running",
  });
});

const convertSchema = z.object({
  qris: z.string().min(1, "QRIS string is required"),
  amount: z
    .union([
      z.number().positive("Amount must be a positive number"),
      z
        .string()
        .regex(/^\d+$/, "Amount must be a numeric string")
        .transform(Number),
    ])
    .optional(),
});

const verifySchema = z.object({
  qris: z.string().min(1, "QRIS string is required"),
});

// Endpoint: Convert Static to Dynamic
app.post(
  "/api/v1/convert",
  zValidator("json", convertSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Validation Error",
          errors: result.error.issues,
        },
        400,
      );
    }
  }),
  async (c) => {
    const { qris, amount } = c.req.valid("json");

    try {
      const result = staticToDynamic(qris, amount);
      const isValid = verifyCRC(result);

      return c.json({
        success: true,
        data: {
          qris: result,
          valid: isValid,
        },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          message: "Failed to convert QRIS",
          error: error instanceof Error ? error.message : "Unknown error",
        },
        400,
      );
    }
  },
);

// Endpoint: Convert Static to Dynamic and Return Image
app.post(
  "/api/v1/convert/image",
  zValidator("json", convertSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Validation Error",
          errors: result.error.issues,
        },
        400,
      );
    }
  }),
  async (c) => {
    const { qris, amount } = c.req.valid("json");

    try {
      const result = staticToDynamic(qris, amount);
      const isValid = verifyCRC(result);

      if (!isValid) {
        return c.json(
          {
            success: false,
            message: "Generated QRIS has an invalid CRC check",
          },
          400,
        );
      }

      const imageBuffer = await QRCode.toBuffer(result);
      const buffer = Buffer.from(imageBuffer);
      return c.body(buffer, { headers: { "Content-Type": "image/png" } });
    } catch (error) {
      return c.json(
        {
          success: false,
          message: "Failed to generate QRIS image",
          error: error instanceof Error ? error.message : "Unknown error",
        },
        400,
      );
    }
  },
);

// Endpoint: Verify CRC
app.post(
  "/api/v1/verify-crc",
  zValidator("json", verifySchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Validation Error",
          errors: result.error.issues,
        },
        400,
      );
    }
  }),
  async (c) => {
    const { qris } = c.req.valid("json");

    try {
      const isValid = verifyCRC(qris);
      return c.json({
        success: true,
        data: {
          valid: isValid,
        },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          message: "Failed to verify QRIS",
          error: error instanceof Error ? error.message : "Unknown error",
        },
        400,
      );
    }
  },
);

export default app;
