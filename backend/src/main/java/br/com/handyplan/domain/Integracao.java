package br.com.handyplan.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

/** Um plugin de comunicação de um usuário: se está ativo e os dados de conexão. */
@Entity
@Table(name = "integracoes")
@Getter @Setter @NoArgsConstructor
public class Integracao {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoIntegracao tipo;
    @Column(nullable = false)
    private boolean ativo;
    @Column(length = 200)
    private String destino;
    private Long chatId;
    @Column(length = 40, unique = true)
    private String codigoVinculo;
    @Column(columnDefinition = "TEXT")
    private String googleRefreshToken;
    @Column(nullable = false)
    private OffsetDateTime atualizadoEm;

    @PrePersist
    @PreUpdate
    void aoSalvar() {
        atualizadoEm = OffsetDateTime.now();
    }

    /** Pronto para receber mensagens: e-mail com destino, Telegram com conversa, Google com conta. */
    public boolean conectado() {
        return switch (tipo) {
            case EMAIL -> destino != null && !destino.isBlank();
            case TELEGRAM -> chatId != null;
            case GOOGLE -> googleRefreshToken != null;
        };
    }
}
