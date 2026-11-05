package br.com.handyplan.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "calculos_trajeto")
@Getter @Setter @NoArgsConstructor
public class CalculoTrajeto {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tarefa_id")
    private Tarefa tarefa;
    @Column(nullable = false)
    private Integer duracaoSeg;
    @Column(nullable = false)
    private OffsetDateTime saidaSugerida;
    @Column(nullable = false)
    private OffsetDateTime calculadoEm;
}
