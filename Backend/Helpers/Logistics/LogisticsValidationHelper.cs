using System.Net.Mail;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace EmployeeManagementSystem.Helpers.Logistics
{
    /// <summary>
    /// Shared server-side field and workflow validation helpers across Logistics services.
    /// Throws <see cref="InvalidOperationException"/> so controllers consistently return 400 BadRequest.
    /// </summary>
    public static class LogisticsValidationHelper
    {
        private static readonly Regex CodeRegex = new(@"^[A-Za-z0-9_-]+$", RegexOptions.Compiled);
        private static readonly Regex CurrencyRegex = new(@"^[A-Za-z]{3}$", RegexOptions.Compiled);
        private static readonly Regex PhoneAllowedRegex = new(@"^[+\d\s().-]+$", RegexOptions.Compiled);
        private static readonly Regex RegistrationRegex = new(@"^[A-Za-z0-9\s-]{4,24}$", RegexOptions.Compiled);
        private static readonly Regex VinRegex = new(@"^[A-Za-z0-9-]{6,32}$", RegexOptions.Compiled);
        private static readonly Regex BloodGroupRegex = new(@"^(A|B|AB|O)[+-]$", RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public static void ValidateCode(string? value, string label, bool required = false, int maxLength = 64)
        {
            var trimmed = (value ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed))
            {
                if (required) throw new InvalidOperationException($"{label} is required.");
                return;
            }
            if (trimmed.Length > maxLength)
                throw new InvalidOperationException($"{label} cannot exceed {maxLength} characters.");
            if (!CodeRegex.IsMatch(trimmed))
                throw new InvalidOperationException($"{label} may only contain letters, numbers, hyphens, and underscores.");
        }

        public static void ValidateCurrency(string? value, string label = "Currency")
        {
            var trimmed = (value ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed))
                throw new InvalidOperationException($"{label} is required.");
            if (!CurrencyRegex.IsMatch(trimmed))
                throw new InvalidOperationException($"{label} must be a 3-letter ISO currency code (e.g., INR, USD).");
        }

        public static void ValidateEmail(string? value, string label = "Email")
        {
            var trimmed = (value ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed)) return;
            if (trimmed.Length > 150)
                throw new InvalidOperationException($"{label} cannot exceed 150 characters.");
            if (!MailAddress.TryCreate(trimmed, out _))
                throw new InvalidOperationException($"Enter a valid {label.ToLowerInvariant()} address.");
        }

        public static void ValidatePhone(string? value, string label = "Phone")
        {
            var trimmed = (value ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed)) return;
            var digitCount = trimmed.Count(char.IsDigit);
            if (!PhoneAllowedRegex.IsMatch(trimmed) || digitCount < 7 || digitCount > 15)
                throw new InvalidOperationException($"{label} must contain 7 to 15 digits.");
        }

        public static void ValidateLatLngPair(decimal? latitude, decimal? longitude, bool required = false)
        {
            var hasLat = latitude.HasValue;
            var hasLng = longitude.HasValue;
            if (!required && !hasLat && !hasLng) return;

            if (!hasLat)
                throw new InvalidOperationException(hasLng ? "Latitude is required when Longitude is provided." : "Latitude is required.");
            if (!hasLng)
                throw new InvalidOperationException(hasLat ? "Longitude is required when Latitude is provided." : "Longitude is required.");

            if (latitude!.Value < -90m || latitude.Value > 90m)
                throw new InvalidOperationException("Latitude must be between -90 and 90.");
            if (longitude!.Value < -180m || longitude.Value > 180m)
                throw new InvalidOperationException("Longitude must be between -180 and 180.");
        }

        public static void ValidatePositive(decimal value, string label, decimal? max = null)
        {
            if (value <= 0m)
                throw new InvalidOperationException($"{label} must be greater than 0.");
            if (max.HasValue && value > max.Value)
                throw new InvalidOperationException($"{label} cannot exceed {max.Value}.");
        }

        public static void ValidateNonNegative(decimal? value, string label, decimal? max = null)
        {
            if (!value.HasValue) return;
            if (value.Value < 0m)
                throw new InvalidOperationException($"{label} must be 0 or greater.");
            if (max.HasValue && value.Value > max.Value)
                throw new InvalidOperationException($"{label} cannot exceed {max.Value}.");
        }

        public static void ValidateIntRange(int? value, string label, int min, int max)
        {
            if (!value.HasValue) return;
            if (value.Value < min || value.Value > max)
                throw new InvalidOperationException($"{label} must be between {min} and {max}.");
        }

        public static void ValidateDateOrder(DateTime? start, DateTime? end, string startLabel, string endLabel)
        {
            if (!start.HasValue || !end.HasValue) return;
            if (end.Value.Date < start.Value.Date)
                throw new InvalidOperationException($"{endLabel} cannot be earlier than {startLabel}.");
        }

        public static void ValidateRegistrationNumber(string? regNumber)
        {
            var trimmed = (regNumber ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed))
                throw new InvalidOperationException("RegistrationNumber is required.");
            var alnumCount = trimmed.Count(char.IsLetterOrDigit);
            if (!RegistrationRegex.IsMatch(trimmed) || alnumCount < 4)
                throw new InvalidOperationException("RegistrationNumber must contain 4 to 24 valid characters.");
        }

        public static void ValidateVin(string? vin)
        {
            var trimmed = (vin ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed)) return;
            if (!VinRegex.IsMatch(trimmed))
                throw new InvalidOperationException("VIN / Chassis number must be 6 to 32 alphanumeric characters.");
        }

        public static void ValidateBloodGroup(string? bloodGroup)
        {
            var trimmed = (bloodGroup ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed)) return;
            if (!BloodGroupRegex.IsMatch(trimmed))
                throw new InvalidOperationException("BloodGroup must be a valid ABO/Rh type (e.g., O+, A-, AB+).");
        }

        public static void ValidateNonEmptyJsonArray(string? json, string label)
        {
            if (string.IsNullOrWhiteSpace(json))
                throw new InvalidOperationException($"{label} must contain at least one item.");
            try
            {
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() == 0)
                    throw new InvalidOperationException($"{label} must contain at least one item.");
            }
            catch (JsonException)
            {
                throw new InvalidOperationException($"{label} must be a valid JSON array.");
            }
        }
    }
}

