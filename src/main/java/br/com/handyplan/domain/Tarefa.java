package br.com.handyplan.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "tarefas")
@Getter @Setter @NoArgsConstructor
public class Tarefa {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;
    @Column(nullable = false, length = 150)
    private String titulo;
    @Column(length = 2000)
    private String descricao;
    @Column(nullable = false)
    private OffsetDateTime inicio;
    @Column(nullable = false)
    private Integer duracaoMin;
    /** Dias da semana, ex.: "SEG,QUA,SEX". Nula = tarefa única. */
    @Column(length = 40)
    private String recorrencia;
    @ManyToOne
    @JoinColumn(name = "local_origem_id")
    private Local localOrigem;
    @ManyToOne
    @JoinColumn(name = "local_destino_id")
    private Local localDestino;
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private ModoTransporte modoTransporte;
    @Column(nullable = false)
    private Integer folgaMin = 10;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusTarefa status = StatusTarefa.PENDENTE;
    @Column(nullable = false, updatable = false)
    private OffsetDateTime criadoEm;

    @PrePersist
    void aoCriar() {
        if (criadoEm == null) criadoEm = OffsetDateTime.now();
    }
}
