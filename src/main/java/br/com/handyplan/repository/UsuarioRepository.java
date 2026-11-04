package br.com.handyplan.repository;

import br.com.handyplan.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);

    Optional<Usuario> findFirstByOrderByIdAsc();

    boolean existsByEmail(String email);
}
