package br.com.handyplan.service;

import br.com.handyplan.domain.DiaSemana;
import br.com.handyplan.domain.Local;
import br.com.handyplan.domain.StatusTarefa;
import br.com.handyplan.domain.Tarefa;
import br.com.handyplan.domain.Usuario;
import br.com.handyplan.dto.StatusRequest;
import br.com.handyplan.dto.TarefaRequest;
import br.com.handyplan.dto.TarefaResponse;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.exception.RequisicaoInvalidaException;
import br.com.handyplan.repository.LocalRepository;
import br.com.handyplan.repository.TarefaRepository;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class TarefaService {

    private static final int MAX_DIAS_INTERVALO = 366;

    private final TarefaRepository tarefas;
    private final LocalRepository locais;
    private final UsuarioRepository usuarios;
    private final ApplicationEventPublisher eventos;

    public TarefaService(TarefaRepository tarefas, LocalRepository locais, UsuarioRepository usuarios, ApplicationEventPublisher eventos) {
        this.tarefas = tarefas;
        this.locais = locais;
        this.usuarios = usuarios;
        this.eventos = eventos;
    }

    /** Lista as tarefas do intervalo [de, ate] (datas no fuso do usuário), expandindo recorrências. */
    @Transactional(readOnly = true)
    public List<TarefaResponse> listar(Long usuarioId, LocalDate de, LocalDate ate) {
        if (ate.isBefore(de)) {
            throw new RequisicaoInvalidaException("'ate' deve ser igual ou posterior a 'de'");
        }
        if (ChronoUnit.DAYS.between(de, ate) >= MAX_DIAS_INTERVALO) {
            throw new RequisicaoInvalidaException("O intervalo máximo é de " + MAX_DIAS_INTERVALO + " dias");
        }
        ZoneId fuso = fusoDe(usuarioId);
        return expandir(usuarioId, de, ate, fuso);
    }

    @Transactional(readOnly = true)
    public List<TarefaResponse> hoje(Long usuarioId) {
        ZoneId fuso = fusoDe(usuarioId);
        LocalDate hoje = LocalDate.now(fuso);
        return expandir(usuarioId, hoje, hoje, fuso);
    }

    public TarefaResponse criar(Long usuarioId, TarefaRequest req) {
        Tarefa t = new Tarefa();
        t.setUsuario(usuarios.getReferenceById(usuarioId));
        preencher(t, usuarioId, req);
        Tarefa salva = tarefas.save(t);
        // Os plugins (ex.: Google Agenda) recebem a tarefa só depois do commit
        eventos.publishEvent(new TarefaCriada(usuarioId, salva.getId()));
        return resposta(salva, usuarioId);
    }

    public TarefaResponse atualizar(Long usuarioId, Long id, TarefaRequest req) {
        Tarefa t = buscar(usuarioId, id);
        preencher(t, usuarioId, req);
        return resposta(t, usuarioId);
    }

    /** Muda só início e duração, preservando os demais campos. */
    public TarefaResponse reagendar(Long usuarioId, Long id, OffsetDateTime inicio, int duracaoMin) {
        Tarefa t = buscar(usuarioId, id);
        t.setInicio(inicio);
        t.setDuracaoMin(duracaoMin);
        return resposta(t, usuarioId);
    }

    public TarefaResponse alterarStatus(Long usuarioId, Long id, StatusRequest req) {
        Tarefa t = buscar(usuarioId, id);
        t.setStatus(req.status());
        return resposta(t, usuarioId);
    }

    public void excluir(Long usuarioId, Long id) {
        tarefas.delete(buscar(usuarioId, id));
    }

    // ---- internos ----

    private List<TarefaResponse> expandir(Long usuarioId, LocalDate de, LocalDate ate, ZoneId fuso) {
        OffsetDateTime inicioJanela = de.atStartOfDay(fuso).toOffsetDateTime();
        OffsetDateTime fimJanela = ate.plusDays(1).atStartOfDay(fuso).toOffsetDateTime();
        List<TarefaResponse> resultado = new ArrayList<>();

        tarefas.findByUsuarioIdAndRecorrenciaIsNullAndInicioGreaterThanEqualAndInicioLessThan(
                        usuarioId, inicioJanela, fimJanela)
                .forEach(t -> resultado.add(TarefaResponse.de(t, t.getInicio(), fuso)));

        for (Tarefa t : tarefas.findByUsuarioIdAndRecorrenciaIsNotNullAndInicioLessThan(usuarioId, fimJanela)) {
            Set<DayOfWeek> dias = DiaSemana.parse(t.getRecorrencia());
            ZonedDateTime primeira = t.getInicio().atZoneSameInstant(fuso);
            LocalTime hora = primeira.toLocalTime();
            LocalDate dia = de.isBefore(primeira.toLocalDate()) ? primeira.toLocalDate() : de;
            for (; !dia.isAfter(ate); dia = dia.plusDays(1)) {
                if (dias.contains(dia.getDayOfWeek())) {
                    OffsetDateTime ocorrencia = ZonedDateTime.of(dia, hora, fuso).toOffsetDateTime();
                    resultado.add(TarefaResponse.de(t, ocorrencia, fuso));
                }
            }
        }
        resultado.sort(Comparator.comparing(TarefaResponse::inicio).thenComparing(TarefaResponse::id));
        return resultado;
    }

    private void preencher(Tarefa t, Long usuarioId, TarefaRequest req) {
        t.setTitulo(req.titulo().trim());
        t.setDescricao(req.descricao());
        t.setInicio(req.inicio());
        t.setDuracaoMin(req.duracaoMin());
        t.setRecorrencia(req.recorrencia());
        t.setLocalOrigem(local(usuarioId, req.localOrigemId()));
        t.setLocalDestino(local(usuarioId, req.localDestinoId()));
        t.setModoTransporte(req.modoTransporte());
        t.setFolgaMin(req.folgaMin() != null ? req.folgaMin() : 10);
    }

    private Local local(Long usuarioId, Long id) {
        if (id == null) return null;
        return locais.findByIdAndUsuarioId(id, usuarioId)
                .orElseThrow(() -> new NaoEncontradoException("Local não encontrado: " + id));
    }

    private Tarefa buscar(Long usuarioId, Long id) {
        return tarefas.findByIdAndUsuarioId(id, usuarioId)
                .orElseThrow(() -> new NaoEncontradoException("Tarefa não encontrada"));
    }

    private TarefaResponse resposta(Tarefa t, Long usuarioId) {
        return TarefaResponse.de(t, t.getInicio(), fusoDe(usuarioId));
    }

    private ZoneId fusoDe(Long usuarioId) {
        Usuario u = usuarios.findById(usuarioId)
                .orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado"));
        return ZoneId.of(u.getFusoHorario());
    }
}
