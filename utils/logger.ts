const isProduction = process.env.NODE_ENV === "production";

class Logger {
  info(message: string, ...args: any[]): void {
    if (!isProduction) {
      console.log(message, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (!isProduction) {
      console.warn(message, ...args);
    }
  }

  error(message: string, ...args: any[]): void {
    console.error(message, ...args);
  }
}

export const logger = new Logger();
