package br.com.handyplan.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "usuarios")
@Getter @Setter @NoArgsConstructor
public class Usuario {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 120)
    private String nome;
    @Column(nullable = false, unique = true, length = 180)
    private String email;
    /** Hash da senha (BCrypt). Nulo para visitantes, que entram sem senha. */
    @Column(length = 100)
    private String senhaHash;
    @Column(nullable = false)
    private boolean visitante;
    /** Último login (ou retomada do visitante); visitantes sem acesso há 30 dias são apagados. */
    private OffsetDateTime ultimoAcesso;
    @Column(nullable = false, length = 60)
    private String fusoHorario = "America/Sao_Paulo";
    @Column(nullable = false, updatable = false)
    private OffsetDateTime criadoEm;

    @PrePersist
    void aoCriar() {
        if (criadoEm == null) criadoEm = OffsetDateTime.now();
        if (ultimoAcesso == null) ultimoAcesso = criadoEm;
    }
}
