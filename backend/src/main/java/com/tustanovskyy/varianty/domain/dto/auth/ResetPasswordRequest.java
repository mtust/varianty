package com.tustanovskyy.varianty.domain.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
		@NotBlank String email,
		@NotBlank String code,
		@NotBlank @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String newPassword) {
}
