-- Texte de présentation affiché sur la page de chaque boutique (/boutiques/<slug>).
alter table stores add column if not exists description text not null default '';
