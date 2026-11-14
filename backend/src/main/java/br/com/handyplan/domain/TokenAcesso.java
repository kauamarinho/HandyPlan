package br.com.handyplan.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

/** Token de acesso pessoal. Guarda só o hash (SHA-256) e o começo do token, para a pessoa reconhecê-lo na lista. */
@Entity
@Table(name = "tokens_acesso")
@Getter @Setter @NoArgsConstructor
public class TokenAcesso {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    @Column(nullable = false, length = 60)
    private String nome;
    @Column(nullable = false, length = 12)
    private String prefixo;
    @Column(nullable = false, length = 64, unique = true)
    private String hash;
    @Column(nullable = false)
    private OffsetDateTime criadoEm = OffsetDateTime.now();
    private OffsetDateTime ultimoUso;
}
