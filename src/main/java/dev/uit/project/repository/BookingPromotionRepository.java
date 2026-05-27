package dev.uit.project.repository;

import dev.uit.project.domain.BookingPromotion;
import dev.uit.project.domain.BookingPromotionId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingPromotionRepository extends JpaRepository<BookingPromotion, BookingPromotionId> {
}
