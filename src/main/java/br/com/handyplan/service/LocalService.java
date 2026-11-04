package br.com.handyplan.service;

import br.com.handyplan.domain.Local;
import br.com.handyplan.dto.LocalRequest;
import br.com.handyplan.dto.LocalResponse;
import br.com.handyplan.exception.NaoEncontradoException;
import br.com.handyplan.repository.LocalRepository;
import br.com.handyplan.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class LocalService {

    private final LocalRepository locais;
    private final UsuarioRepository usuarios;

    public LocalService(LocalRepository locais, UsuarioRepository usuarios) {
        this.locais = locais;
        this.usuarios = usuarios;
    }

    @Transactional(readOnly = true)
    public List<LocalResponse> listar(Long usuarioId) {
        return locais.findByUsuarioIdOrderByApelido(usuarioId).stream().map(LocalResponse::de).toList();
    }

    public LocalResponse criar(Long usuarioId, LocalRequest req) {
        Local l = new Local();
        l.setUsuario(usuarios.getReferenceById(usuarioId));
        preencher(l, req);
        return LocalResponse.de(locais.save(l));
    }

    public LocalResponse atualizar(Long usuarioId, Long id, LocalRequest req) {
        Local l = buscar(usuarioId, id);
        preencher(l, req);
        return LocalResponse.de(l);
    }

    public void excluir(Long usuarioId, Long id) {
        locais.delete(buscar(usuarioId, id));
    }

    private Local buscar(Long usuarioId, Long id) {
        return locais.findByIdAndUsuarioId(id, usuarioId)
                .orElseThrow(() -> new NaoEncontradoException("Local não encontrado"));
    }

    private static void preencher(Local l, LocalRequest req) {
        l.setApelido(req.apelido().trim());
        l.setEndereco(req.endereco().trim());
        l.setLatitude(req.latitude());
        l.setLongitude(req.longitude());
    }
}
