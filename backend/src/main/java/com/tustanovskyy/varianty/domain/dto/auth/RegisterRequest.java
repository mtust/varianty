package com.tustanovskyy.varianty.domain.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank @Email(message = "Enter a valid email") String email,
		@NotBlank @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password,
		@NotBlank @Size(min = 1, max = 40) String displayName) {
}
