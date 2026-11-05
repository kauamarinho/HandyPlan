package br.com.handyplan.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;

/**
 * Serve o front embutido (classpath:/static, gerado pelo profile "full") e faz o fallback de SPA:
 * um GET que não é arquivo estático nem /api/** devolve index.html, para o React Router funcionar ao recarregar.
 * Sem o front embutido (só backend), nada é servido e tudo segue como 404 JSON.
 */
@Configuration
@Order(Ordered.HIGHEST_PRECEDENCE) // registra "/**" antes do padrão do Spring Boot
public class SpaConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Assets do Vite têm hash no nome: cache longo e imutável.
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable());
        // Registrar "/**" desativa o registro estático padrão do Boot, então os locais padrão são repetidos aqui.
        // index.html (e o fallback) sempre revalidam, para um novo deploy nunca ficar preso a assets antigos.
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/", "classpath:/public/",
                        "classpath:/resources/", "classpath:/META-INF/resources/")
                .setCacheControl(CacheControl.noCache())
                // Arquivos dentro do JAR têm data fixa (1980, build reproduzível do Maven): com Last-Modified o
                // navegador revalidava, recebia 304 e seguia com o index.html de um deploy antigo.
                .setUseLastModified(false)
                .resourceChain(false)
                .addResolver(new SpaResourceResolver());
    }

    private static final Set<String> EXTENSOES_DE_ARQUIVO = Set.of(
            "js", "mjs", "css", "map", "json", "txt", "xml", "html", "ico", "png", "jpg", "jpeg", "gif", "webp",
            "avif", "svg", "woff", "woff2", "ttf", "otf", "eot", "mp4", "webm", "mp3", "pdf", "wasm", "webmanifest");

    static class SpaResourceResolver extends PathResourceResolver {
        @Override
        protected Resource getResource(String caminho, Resource local) throws IOException {
            Resource arquivo = super.getResource(caminho, local);
            if (arquivo != null) {
                return arquivo;
            }
            if (naoEhRotaDoFront(caminho)) {
                return null; // vira 404 (JSON, pelo ApiExceptionHandler)
            }
            Resource index = local.createRelative("index.html");
            return index.exists() && index.isReadable() ? index : null;
        }

        /** /api/** e pedidos de arquivo (extensão conhecida) nunca caem no fallback; "/locais/1.5" ainda é rota do front. */
        private static boolean naoEhRotaDoFront(String caminho) {
            if (caminho.equals("api") || caminho.startsWith("api/")) {
                return true;
            }
            String ultimo = caminho.substring(caminho.lastIndexOf('/') + 1);
            int ponto = ultimo.lastIndexOf('.');
            return ponto >= 0 && EXTENSOES_DE_ARQUIVO.contains(ultimo.substring(ponto + 1).toLowerCase());
        }
    }
}
