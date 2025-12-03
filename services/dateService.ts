
export interface DateValidationResult {
  isValid: boolean;
  parsedDate: Date;
  originalString: string;
  confidence: "high" | "medium" | "low";
  warnings: string[];
}

export class DateService {
  private static readonly DATE_PATTERNS = [

    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/,

    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2})$/,

    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,

    /^(\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/,

    /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/,
  ];

  private static readonly TIMEZONE_OFFSET = -3;

  static validateAndParseDate(dateString: string): DateValidationResult {
    const warnings: string[] = [];

    if (!dateString || typeof dateString !== "string") {
      return {
        isValid: false,
        parsedDate: new Date(),
        originalString: dateString || "",
        confidence: "low",
        warnings: ["Data não fornecida ou inválida"],
      };
    }

    const trimmedDate = dateString.trim();

    for (let i = 0; i < this.DATE_PATTERNS.length; i++) {
      const pattern = this.DATE_PATTERNS[i];
      const match = trimmedDate.match(pattern);

      if (match) {
        try {
          const parsedDate = this.parseMatchedDate(match, i);
          const validation = this.validateParsedDate(parsedDate, trimmedDate);

          if (validation.isValid) {
            return {
              isValid: true,
              parsedDate: validation.date,
              originalString: dateString,
              confidence: validation.confidence,
              warnings: validation.warnings,
            };
          } else {
            warnings.push(...validation.warnings);
          }
        } catch (error) {
          warnings.push(`Erro ao processar padrão ${i + 1}: ${error}`);
        }
      }
    }

    const fallbackDate = new Date(dateString);
    if (!isNaN(fallbackDate.getTime())) {
      warnings.push("Usou fallback Date.parse()");
      return {
        isValid: true,
        parsedDate: fallbackDate,
        originalString: dateString,
        confidence: "low",
        warnings,
      };
    }

    warnings.push("Não foi possível interpretar a data, usando data atual");
    return {
      isValid: false,
      parsedDate: new Date(),
      originalString: dateString,
      confidence: "low",
      warnings,
    };
  }

  private static parseMatchedDate(
    match: RegExpMatchArray,
    patternIndex: number
  ): Date {
    switch (patternIndex) {
      case 0:
      case 1:
        return new Date(
          Number.parseInt(match[3]),
          Number.parseInt(match[2]) - 1,
          Number.parseInt(match[1]),
          Number.parseInt(match[4]) || 0,
          Number.parseInt(match[5]) || 0,
          Number.parseInt(match[6]) || 0
        );

      case 2:
        return new Date(
          Number.parseInt(match[3]),
          Number.parseInt(match[2]) - 1,
          Number.parseInt(match[1])
        );

      case 3:
        return new Date(
          Number.parseInt(match[3]),
          Number.parseInt(match[2]) - 1,
          Number.parseInt(match[1]),
          Number.parseInt(match[4]) || 0,
          Number.parseInt(match[5]) || 0,
          Number.parseInt(match[6]) || 0
        );

      case 4:
        return new Date(
          Number.parseInt(match[1]),
          Number.parseInt(match[2]) - 1,
          Number.parseInt(match[3]),
          Number.parseInt(match[4]) || 0,
          Number.parseInt(match[5]) || 0,
          Number.parseInt(match[6]) || 0
        );

      default:
        throw new Error(`Padrão não implementado: ${patternIndex}`);
    }
  }

  private static validateParsedDate(
    date: Date,
    originalString: string
  ): {
    isValid: boolean;
    date: Date;
    confidence: "high" | "medium" | "low";
    warnings: string[];
  } {
    const warnings: string[] = [];

    if (isNaN(date.getTime())) {
      return {
        isValid: false,
        date: new Date(),
        confidence: "low",
        warnings: ["Data resultante é inválida"],
      };
    }

    const now = new Date();
    const minDate = new Date(2020, 0, 1);
    const maxDate = new Date(now.getFullYear() + 1, 11, 31);

    if (date < minDate) {
      warnings.push("Data muito antiga, pode estar incorreta");
      return {
        isValid: false,
        date: new Date(),
        confidence: "low",
        warnings,
      };
    }

    if (date > maxDate) {
      warnings.push("Data no futuro, pode estar incorreta");
      return {
        isValid: false,
        date: new Date(),
        confidence: "low",
        warnings,
      };
    }

    const diffDays = Math.abs(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );
    let confidence: "high" | "medium" | "low" = "high";

    if (diffDays > 365) {
      confidence = "medium";
      warnings.push("Data com mais de 1 ano de diferença");
    } else if (diffDays > 30) {
      confidence = "medium";
      warnings.push("Data com mais de 30 dias de diferença");
    }

    return {
      isValid: true,
      date,
      confidence,
      warnings,
    };
  }

  static generateScanTimestamp(): Date {
    return new Date();
  }

  static formatForDisplay(date: Date | string, includeTime = true): string {
    const dateObj = typeof date === "string" ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return "Data inválida";
    }

    const options: Intl.DateTimeFormatOptions = {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "America/Sao_Paulo",
    };

    if (includeTime) {
      options.hour = "2-digit";
      options.minute = "2-digit";
    }

    return new Intl.DateTimeFormat("pt-BR", options).format(dateObj);
  }

  static formatForInput(date: Date | string): string {
    const dateObj = typeof date === "string" ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return "";
    }

    const day = dateObj.getDate().toString().padStart(2, "0");
    const month = (dateObj.getMonth() + 1).toString().padStart(2, "0");
    const year = dateObj.getFullYear();

    return `${day}/${month}/${year}`;
  }

  static getRelativeTime(date: Date | string): string {
    const dateObj = typeof date === "string" ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return "Data inválida";
    }

    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMinutes < 1) return "Agora mesmo";
    if (diffMinutes < 60) return `${diffMinutes} min atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays} dias atrás`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} semanas atrás`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} meses atrás`;

    return `${Math.floor(diffDays / 365)} anos atrás`;
  }
}
